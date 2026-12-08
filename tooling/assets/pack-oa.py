"""Build the redistributable regional GLBs from the two verified Open Anatomy 3D sources.

Usage: python pack-oa.py work-directory dist/models
Requires Python 3, numpy, Node 20+. Run unpack-oa.mjs first for each specimen.
"""
import argparse
from collections import defaultdict
import hashlib
import json
from pathlib import Path
import struct
import subprocess

import numpy as np


CATEGORIES = {
    'Neurological': 'nervous', 'Cardiovascular': 'cardio', 'Respiratory': 'respiratory',
    'Digestive': 'digestive', 'Oral / ENT': 'digestive', 'Renal / Urinary': 'urinary',
    'Reproductive': 'reproductive', 'Endocrine': 'endocrine', 'Immune / Lymphatic': 'lymph',
    'Eye / Sensory': 'sensory',
}
SOURCE_SHA = {'male': 'f173c5a08e93fb3eef85c64859680b94ad7c2aed',
              'female': '53a6203083490251fd7bb6421f5698db9bccd4c9'}
FEMALE_ORGANS = set('uterus vagina ovary_l ovary_r fallopian_tubes breast_l breast_r'.split())
REGIONS = {
    'head': 'brain brainstem cerebellum cranial_nerves eye pituitary skull mandible salivary_glands teeth tongue arteries_head',
    'neck': 'neck_muscles spine_cervical larynx pharynx carotid',
    'thorax': 'heart lung intercostals diaphragm chest_muscles bronchi trachea breast thymus clavicle ribs scapula sternum spine_thoracic esophagus arteries_thorax veins_thorax coronary_arteries pulmonary_vessels vena_cava_superior',
    'abdomen': 'abdominal_muscles adrenal appendix kidney colon gallbladder liver pancreas small_intestine spleen stomach spine_lumbar arteries_abdomen veins_abdomen',
    'pelvis': 'pelvis reproductive ovary prostate bladder uterus vagina fallopian_tubes pelvic_floor gluteal iliopsoas ureter arteries_pelvis veins_pelvis',
    'arm': 'deltoid forearm_muscles rotator_cuff upper_arm_muscles shoulder_muscles forearm humerus arteries_arm veins_arm',
    'hand': 'hand hand_muscles',
    'leg': 'calf hamstrings adductors quadriceps shin_muscles patella lower_leg femur arteries_leg veins_leg',
    'foot': 'foot foot_muscles',
    'whole': 'skin spinal_cord back_muscles trapezius aorta vena_cava_inferior',
}
REGION_FOR = {key: group for group, keys in REGIONS.items() for key in keys.split()}


def region(key):
    base = key[:-2] if key.endswith(('_l', '_r')) else key
    return REGION_FOR[base]


def system(entry):
    if entry['system'] == 'skin':
        return 'integument'
    if entry['system'] == 'skeleton':
        return 'skeletal'
    if entry['system'] == 'muscles':
        return 'muscular'
    # Pancreas retains both endocrine and digestive functions in the study metadata.
    return CATEGORIES[entry['category']]


def accessor(doc, expanded, index):
    a = doc['accessors'][index]
    v = doc['bufferViews'][a['bufferView']]
    dtype = np.dtype({5120: 'i1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}[a['componentType']])
    columns = {'SCALAR': 1, 'VEC3': 3}[a['type']]
    stride = v.get('byteStride', columns * dtype.itemsize)
    values = np.ndarray((a['count'], columns), dtype, expanded,
                        v.get('byteOffset', 0) + a.get('byteOffset', 0), (stride, dtype.itemsize))
    if a.get('normalized'):
        return np.maximum(-1, values.astype(np.float32) / np.iinfo(dtype).max)
    return values.copy()


def simplify(points, normals, faces, keep):
    if len(faces) < 135:
        return points, normals, faces
    # Remap exact seam duplicates before edge collapse; independent structures stay separate.
    unique, inverse = np.unique(points, axis=0, return_inverse=True)
    merged = np.ascontiguousarray(inverse[faces], dtype='<u4')
    unique = np.ascontiguousarray(unique, dtype='<f4')
    target = max(45, int(len(faces) * keep))
    data = struct.pack('<3I', len(unique), len(faces), target) + unique.tobytes() + merged.tobytes()
    result = subprocess.run(['node', str(Path(__file__).with_name('simplify.mjs'))],
                            input=data, capture_output=True, check=True)
    reduced = np.frombuffer(result.stdout, dtype='<u4').reshape(-1, 3)
    if not len(reduced):
        return points, normals, faces
    used, remapped = np.unique(reduced.ravel(), return_inverse=True)
    # Average the source smooth normals at seams; the detailed geometry remains untouched.
    averaged = np.zeros_like(unique)
    np.add.at(averaged, inverse, normals)
    averaged /= np.maximum(1e-8, np.linalg.norm(averaged, axis=1, keepdims=True))
    return unique[used], averaged[used], remapped.reshape(-1, 3)


def as_bounds(points):
    return np.round([points.min(axis=0), points.max(axis=0)], 7).astype(float).tolist()


def srgb_to_linear(value):
    value = value / 255
    return value / 12.92 if value < 0.04045 else ((value + 0.055) / 1.055) ** 2.4


def write_glb(path, entries):
    doc = {'asset': {'version': '2.0', 'generator': 'Lucky Anatomy 3D regional mesh packer',
                     'copyright': 'BodyParts3D © DBCLS; HuBMAP Human Reference Atlas; MakeHuman; Open Anatomy 3D. Model: CC BY 4.0.'},
           'scene': 0, 'scenes': [{'nodes': []}], 'nodes': [], 'meshes': [], 'materials': [],
           'accessors': [], 'bufferViews': [], 'buffers': []}
    block = bytearray()

    def add(array, component, kind, target, bounds=None):
        block.extend(b'\0' * (-len(block) % 4))
        view = {'buffer': 0, 'byteOffset': len(block), 'byteLength': array.nbytes, 'target': target}
        idx = len(doc['accessors'])
        info = {'bufferView': len(doc['bufferViews']), 'componentType': component,
                'count': len(array), 'type': kind}
        if bounds is not None:
            info['min'], info['max'] = bounds
        doc['bufferViews'].append(view)
        doc['accessors'].append(info)
        block.extend(array.tobytes())
        return idx

    for record, (points, normals, faces) in entries:
        points = np.ascontiguousarray(points, dtype='<f4')
        normals = np.ascontiguousarray(normals, dtype='<f4')
        inds = np.ascontiguousarray(faces.ravel(), dtype='<u2' if len(points) <= 65536 else '<u4')
        assert np.isfinite(points).all() and np.isfinite(normals).all() and inds.max() < len(points)
        # glTF accessor min/max are the exact encoded values, not rounded manifest metadata.
        p = add(points, 5126, 'VEC3', 34962, [points.min(axis=0).tolist(), points.max(axis=0).tolist()])
        n = add(normals, 5126, 'VEC3', 34962)
        i = add(inds, 5123 if inds.itemsize == 2 else 5125, 'SCALAR', 34963)
        idx = len(doc['nodes'])
        name = record['id']
        col = bytes.fromhex(record['color'][1:])
        doc['materials'].append({'name': name, 'pbrMetallicRoughness': {
            'baseColorFactor': [srgb_to_linear(c) for c in col] + [1], 'metallicFactor': 0, 'roughnessFactor': .64}})
        doc['meshes'].append({'name': name, 'primitives': [{'attributes': {'POSITION': p, 'NORMAL': n},
                                                           'indices': i, 'material': idx, 'mode': 4}]})
        doc['nodes'].append({'name': name, 'mesh': idx, 'extras': {'system': record['system'], 'region': record['region']}})
        doc['scenes'][0]['nodes'].append(idx)
    block.extend(b'\0' * (-len(block) % 4))
    doc['buffers'] = [{'byteLength': len(block)}]
    raw = json.dumps(doc, separators=(',', ':'), ensure_ascii=False).encode()
    raw += b' ' * (-len(raw) % 4)
    out = struct.pack('<4sII', b'glTF', 2, 28 + len(raw) + len(block))
    out += struct.pack('<I4s', len(raw), b'JSON') + raw + struct.pack('<I4s', len(block), b'BIN\0') + block
    assert len(out) < 24 * 1024 ** 2
    path.write_bytes(out)
    return {'sha256': hashlib.sha256(out).hexdigest(), 'bytes': len(out),
            'triangles': sum(len(geometry[2]) for _, geometry in entries)}


def make_specimen(sex, index, work, output):
    doc = json.loads((work / f'{sex}.json').read_text())
    expanded = (work / f'{sex}.bin').read_bytes()
    folder = output / sex
    folder.mkdir(parents=True, exist_ok=True)
    groups = defaultdict(list)
    parts = []
    for node in doc['nodes']:
        if 'mesh' not in node:
            continue
        name = node['name']
        row = index[name]
        primitive, = doc['meshes'][node['mesh']]['primitives']
        assert 'rotation' not in node and 'matrix' not in node
        pos = accessor(doc, expanded, primitive['attributes']['POSITION'])
        pos *= np.array(node['scale'], dtype=np.float32)
        pos += np.array(node['translation'], dtype=np.float32)
        normals = accessor(doc, expanded, primitive['attributes']['NORMAL'])
        normals /= np.maximum(1e-8, np.linalg.norm(normals, axis=1, keepdims=True))
        faces = accessor(doc, expanded, primitive['indices']).reshape(-1, 3)
        gid = region(name)
        record = {'id': name, 'label': row['label'], 'system': system(row), 'region': gid,
                  'color': row['color'], 'bounds': as_bounds(pos), 'chunk': gid,
                  'triangles': len(faces), 'kind': 'mesh'}
        if sex == 'female':
            if name == 'skin':
                record['source'] = 'makehuman-surface'
            elif name in FEMALE_ORGANS:
                record['source'] = 'hra-female'
            else:
                record['source'] = 'bp3d-warped'
        else:
            record['source'] = 'bp3d'
        groups[gid].append((record, (pos, normals, faces)))
        parts.append(record)
    chunks = []
    for gid, entries in sorted(groups.items()):
        low_entries = []
        for record, (pos, norms, faces) in entries:
            # Slender branches need more triangles to survive simplification.
            retention = .38 if record['system'] in ('nervous', 'cardio') else .25
            reduced = simplify(pos, norms, faces, retention)
            record['trianglesLow'] = len(reduced[2])
            low_entries.append((record, reduced))
        chunk = {'id': gid, 'region': gid}
        for quality, geometry in [('low', low_entries), ('high', entries)]:
            target = folder / f'{gid}-{quality}.glb'
            chunk[quality] = f'models/{sex}/{target.name}'
            chunk[quality + 'Stats'] = write_glb(target, geometry)
        chunks.append(chunk)
    coords = np.array([p['bounds'] for p in parts])
    joints = [{'id': r['key'], 'label': r['label'], 'kind': 'landmark',
               'position': r['anchor' if sex == 'male' else 'anchorFemale']}
              for r in index.values() if r['system'] == 'joints']
    return {'id': sex, 'label': f'Open Anatomy · {sex.title()}', 'source': 'Open Anatomy 3D 0.1.0',
            'license': 'CC BY 4.0', 'sourceBlob': SOURCE_SHA[sex],
            'bounds': [coords[:, 0].min(axis=0).tolist(), coords[:, 1].max(axis=0).tolist()],
            'parts': sorted(parts, key=lambda r: r['id']), 'chunks': chunks, 'joints': joints}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('work', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    index = {r['key']: r for r in json.loads((args.work / 'catalog.json').read_text())}
    specs = [make_specimen(s, index, args.work, args.output) for s in ('male', 'female')]
    output = {'version': 1, 'coordinates': 'metres; +X subject left, +Y superior, +Z anterior',
              'licenseUrl': 'https://creativecommons.org/licenses/by/4.0/',
              'attributionUrl': 'models/OPEN-ANATOMY-ATTRIBUTION.md', 'specimens': specs}
    (args.output / 'manifest.json').write_text(json.dumps(output, separators=(',', ':'), ensure_ascii=False) + '\n')
    for s in specs:
        print(s['id'], len(s['parts']), 'selectable mesh groups;', len(s['joints']), 'joint landmarks;',
              sum(c['highStats']['triangles'] for c in s['chunks']), 'triangles at source LOD')


if __name__ == '__main__':
    main()
