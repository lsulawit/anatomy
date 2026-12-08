"""Build independent CC BY-SA Écorché study assets from the pinned upstream glTF.

Usage: python tooling/ecorche/build.py /path/to/ecorche.glb
Build dependencies: numpy, scipy, vtk. Runtime has no build dependencies.
"""
from __future__ import annotations
from collections import defaultdict
from hashlib import sha256
from pathlib import Path
import argparse
import json
import re
import struct

import numpy as np
from scipy.spatial import cKDTree
from vtkmodules.vtkCommonCore import vtkPoints
from vtkmodules.vtkCommonDataModel import vtkPolyData, vtkCellArray
from vtkmodules.vtkFiltersCore import vtkQuadricDecimation
from vtkmodules.util.numpy_support import numpy_to_vtk, numpy_to_vtkIdTypeArray, vtk_to_numpy

PIN = "320805e06aee51e2e6f6b22533eb2a59d43f2d4d"
SOURCE_SHA = "9744d3dffced835961104447d23a781ad469588289ce322d84d000e0d498326c"
OUT = Path(__file__).resolve().parents[2] / "dist/models/ecorche"
COMP = {5120: "i1", 5121: "u1", 5122: "<i2", 5123: "<u2", 5126: "<f4"}
REGIONS = ("head", "neck", "thorax", "abdomen", "pelvis", "arm", "hand", "leg", "foot")
COLORS = {"eye":"#d8e9dc","cartilage":"#b7c6d5","tooth":"#efe9d3","bone":"#d8caa6","muscle":"#a4453e","fascia":"#d8bdab","tendon":"#cfbfa7"}

def compact(d):
    return json.dumps(d, ensure_ascii=False, separators=(",", ":"))

def read_source(path):
    data = path.read_bytes()
    if sha256(data).hexdigest() != SOURCE_SHA:
        raise ValueError("Expected Charleeh/ecorche.glb at the pinned revision")
    n = struct.unpack_from("<I", data, 12)[0]
    return json.loads(data[20:20+n]), memoryview(data)[28+n:]

def access(doc, payload, number):
    a = doc["accessors"][number]
    b = doc["bufferViews"][a["bufferView"]]
    dtype = np.dtype(COMP[a["componentType"]])
    width = {"VEC3":3,"VEC4":4,"SCALAR":1}[a["type"]]
    return np.ndarray((a["count"], width), dtype=dtype, buffer=payload,
        offset=b.get("byteOffset",0)+a.get("byteOffset",0),
        strides=(b.get("byteStride", width*dtype.itemsize),dtype.itemsize)).copy()

def norm(a):
    return a / np.maximum(np.linalg.norm(a, axis=1, keepdims=True), 1e-12)

def geometry(doc, payload, prim):
    at = prim["attributes"]
    pos = access(doc,payload,at["POSITION"]).astype("<f4") * np.float32(.0001)
    normal = norm(access(doc,payload,at["NORMAL"]).astype("<f4"))
    return pos, normal, access(doc,payload,at["COLOR_0"]), access(doc,payload,prim["indices"]).reshape(-1,3)

def simplify(mesh):
    p,n,c,faces = mesh
    if len(faces) < 90: return mesh
    pts = vtkPoints()
    pts.SetData(numpy_to_vtk(p, deep=True))
    cells = vtkCellArray()
    cells.SetData(numpy_to_vtkIdTypeArray(np.arange(0,3*len(faces)+1,3,dtype=np.int64),deep=True),
                  numpy_to_vtkIdTypeArray(faces.astype(np.int64).ravel(),deep=True))
    poly = vtkPolyData()
    poly.SetPoints(pts); poly.SetPolys(cells)
    dec = vtkQuadricDecimation()
    dec.SetInputData(poly)
    dec.SetTargetReduction(min(.78,1-64/len(faces)))
    dec.VolumePreservationOn()
    dec.Update()
    low = dec.GetOutput()
    if low.GetNumberOfPolys() < 6: return mesh
    p2 = vtk_to_numpy(low.GetPoints().GetData()).astype("<f4")
    f2 = vtk_to_numpy(low.GetPolys().GetConnectivityArray()).reshape(-1,3).astype("<u2")
    distances, idx = cKDTree(p).query(p2,k=3)
    weights = 1.0 / np.maximum(distances, 1e-9)
    weights /= weights.sum(axis=1, keepdims=True)
    n2 = norm((n[idx]*weights[:,:,None]).sum(axis=1)).astype("<f4")
    c2 = np.rint((c[idx]*weights[:,:,None]).sum(axis=1)).astype("u1")
    return p2, n2, c2, f2

def triangle_region(name, center):
    x,y,z = center
    # Segments with an anatomical name take precedence over world-space centres.
    if "tooth" in name or re.search(r'depressor anguli oris|depressor labii inferioris|mentalis', name):
        return "head"
    if name in {"atlas", "axis"}: return "neck"
    if "extensor pollicis brevis" in name: return "arm"
    if "fibularis tertius" in name: return "leg"
    if re.search(r'(finger|thumb|hand|wrist|pollicis brevis|opponens pollicis|metacarpal|carpal|capitate|hamate|lunate|pisiform|scaphoid|trapezium|trapezoid|adductor pollicis)', name):
        return "hand"
    if re.search(r'(toe|foot|hallucis brevis|abductor hallucis|adductor hallucis|digitorum brevis|metatarsal|cuneiform|calcaneus|talus|cuboid)',name):
        return "foot"
    if re.search(r'(gluteus|piriformis|gemellus|obturator|hip bone|iliacus|sacrum|quadratus femoris)',name):
        return "pelvis"
    if re.search(r'(scapula|clavicle|deltoid|teres (minor|major)|spinatus|rhomboid|subscapularis)',name):
        return "arm"
    if re.search(r'(cervical|scalenus|sternocleidomastoid|capitis|cervicis|hyoid|sternothyroid|thyrohyoid)',name):
        return "neck"
    if re.search(r'(thoracic|rib|sternum|sternal|xiphoid|trapezius|intercostal|manubrium|pectoralis|latissimus|serratus|subclavius|costal cartilage)',name):
        return "thorax"
    if re.search(r'(abdominis|oblique|linea alba|lumbar|lumborum|psoas|thoracolumbar)',name):
        return "abdomen"
    if y>1.53: return "head"
    if y>1.45: return "neck"
    if abs(x)>.151 and y>.65: return "arm"
    if y<.105: return "foot"
    if y<.955: return "leg"
    return "thorax" if y>1.18 else "abdomen"

def rounded(a):
    return np.round(np.asarray(a, dtype="float64"),5).tolist()

def write_glb(path, records):
    doc = {"asset":{"version":"2.0","generator":"Lucky Anatomy Écorché regional packer","copyright":"Écorché, CC BY-SA 4.0, based on BodyParts3D © DBCLS and Z-Anatomy by Gauthier Kervyn. See UPSTREAM-ATTRIBUTION.md."},
           "scene":0,"scenes":[{"nodes":[]}],"nodes":[],"meshes":[],"materials":[],
           "buffers":[{}],"bufferViews":[],"accessors":[]}
    doc["materials"] = [{"name":name,"pbrMetallicRoughness":{"metallicFactor":0,"roughnessFactor":rough,"baseColorFactor":[1,1,1,1]}}
         for name,rough in [("Bone",.62),("Muscle and connective tissue",.48)]]
    buf = bytearray()
    def accessor(a,typ,kind,index=False):
        while len(buf)%4: buf.append(0)
        i=len(doc["bufferViews"]); offset=len(buf)
        buf.extend(np.ascontiguousarray(a).tobytes())
        doc["bufferViews"].append({"buffer":0,"byteOffset":offset,"byteLength":len(buf)-offset,"target":34963 if index else 34962})
        value={"bufferView":i,"componentType":typ,"count":a.size if index else len(a),"type":("SCALAR" if index else "VEC"+str(a.shape[1]))}
        if kind=="position": value.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
        if kind=="color": value["normalized"]=True
        doc["accessors"].append(value)
        return len(doc["accessors"])-1
    for p,mesh in records:
        pos,normal,color,idx=mesh
        ind=len(doc["meshes"])
        doc["scenes"][0]["nodes"].append(ind)
        doc["nodes"].append({"name":p["id"],"mesh":ind,"extras":{"upstream":p["label"],"side":p["side"],"layer":p["layer"],"tissue":p["tissue"],"source":p["source"],"fma":p.get("fma","")}})
        attrs={"POSITION":accessor(pos,5126,"position"),"NORMAL":accessor(normal,5126,"normal"),"COLOR_0":accessor(color,5121,"color")}
        doc["meshes"].append({"name":p["label"],"primitives":[{"attributes":attrs,"indices":accessor(idx.astype("<u2"),5123,"index",True),
                    "material":0 if p["layer"]=="skeleton" else 1}]})
    while len(buf)%4: buf.append(0)
    doc["buffers"][0]["byteLength"]=len(buf)
    hdr=compact(doc).encode()
    hdr+=b" "*((-len(hdr))%4)
    path.write_bytes(struct.pack("<4sII",b"glTF",2,28+len(hdr)+len(buf))+struct.pack("<I4s",len(hdr),b"JSON")+hdr+struct.pack("<I4s",len(buf),b"BIN\0")+buf)

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source",type=Path)
    args=parser.parse_args()
    doc,payload=read_source(args.source)
    regions=defaultdict(list); all_parts=[]
    for node in doc["nodes"]:
        if "mesh" not in node: continue
        prim=doc["meshes"][node["mesh"]]["primitives"][0]
        high=geometry(doc,payload,prim)
        name=node["name"]; key=name.lower()
        ex=node["extras"]
        tissue=ex.get("tissue","muscle")
        if "tendon" in key: tissue="tendon"
        if any(v in key for v in ("retinaculum","fascia","linea alba","iliotibial tract")) and "tensor fasciae" not in key: tissue="fascia"
        sys="skeletal" if ex["layer"]=="skeleton" else "muscular"
        if tissue=="eye" or key=="external ear": sys="sensory"
        bounds=rounded([high[0].min(axis=0), high[0].max(axis=0)])
        region=triangle_region(key,np.mean(bounds,axis=0))
        part={"id":"ec_"+re.sub(r"[^a-z0-9]+","_",key).strip("_"),"label":name,"en":name,"system":sys,
              "region":region,"color":COLORS[tissue],"bounds":bounds,"chunk":region,"triangles":len(high[3]),"kind":"mesh",
              "side":ex["side"],"source":ex["source"],"layer":ex["layer"],"tissue":tissue}
        if ex.get("fma"): part["fma"]=ex["fma"]
        if ex.get("group"): part["group"]=ex["group"]
        low=simplify(high)
        part["trianglesLow"]=len(low[3])
        regions[region].append((part,high,low)); all_parts.append(part)
    assert len(all_parts)==len({p["id"] for p in all_parts})==634
    chunks=[]
    OUT.mkdir(parents=True,exist_ok=True)
    for r in REGIONS:
        items=regions[r]
        if not items: continue
        d={"id":r,"region":r}
        for lod,i in [("high",1),("low",2)]:
            filename=r+"-"+lod+".glb"
            write_glb(OUT/filename,[(row[0],row[i]) for row in items])
            d[lod]="models/ecorche/"+filename
        chunks.append(d)
    allbounds=np.array([p["bounds"] for p in all_parts])
    specimen={"id":"ecorche","label":"Écorché · male musculoskeletal study","bounds":rounded([allbounds[:,0].min(axis=0),allbounds[:,1].max(axis=0)]),
             "parts":all_parts,"chunks":chunks,"joints":[],"license":"CC BY-SA 4.0","sourceRevision":PIN}
    manifest={"version":1,"specimens":[specimen]}
    from labels import localize
    temp = OUT / "manifest.tmp.json"
    temp.write_text(compact(manifest))
    localize(temp)
    temp.replace(OUT / "manifest.json")
    print(len(all_parts),"parts",sum(p["triangles"] for p in all_parts),"high /",sum(p["trianglesLow"] for p in all_parts),"low triangles.",flush=True)
if __name__=="__main__":
    main()
