"""Integrity checks for the packaged study atlas. Standard Python 3, no dependencies."""
from collections import Counter
import json
from pathlib import Path
import struct
import unicodedata

ROOT=Path(__file__).resolve().parents[2]/"dist"
spec=json.loads((ROOT/"models/ecorche/manifest.json").read_text())["specimens"][0]
parts={p["id"]:p for p in spec["parts"]}
assert len(parts)==len(spec["parts"])==634
counts=Counter()
for lod in ["high","low"]:
    seen=set()
    for chunk in spec["chunks"]:
        filename=ROOT/chunk[lod]; b=filename.read_bytes()
        signature,version,n=struct.unpack_from("<4sII",b)
        assert (signature,version,n)==(b"glTF",2,len(b))
        size,=struct.unpack_from("<I",b,12)
        d=json.loads(b[20:20+size])
        ofs=28+size
        nbin,=struct.unpack_from("<I",b,20+size)
        assert len(b)-ofs==nbin==d["buffers"][0]["byteLength"]
        for node in d["nodes"]:
            k=node["name"]; p=parts[k]
            assert k not in seen and p["chunk"]==chunk["id"]
            seen.add(k)
            pr=d["meshes"][node["mesh"]]["primitives"][0]
            ix=d["accessors"][pr["indices"]]
            v=d["bufferViews"][ix["bufferView"]]
            pos=d["accessors"][pr["attributes"]["POSITION"]]
            normal=d["accessors"][pr["attributes"]["NORMAL"]]
            color=d["accessors"][pr["attributes"]["COLOR_0"]]
            assert pos["count"]==normal["count"]==color["count"] and color["normalized"]
            assert ix["count"]%3==0 and ix["componentType"]==5123
            validix=struct.iter_unpack("<H",memoryview(b)[ofs+v["byteOffset"]:ofs+v["byteOffset"]+v["byteLength"]])
            assert max(i[0] for i in validix)<pos["count"]
            tri=ix["count"]//3
            assert tri==p["triangles" if lod=="high" else "trianglesLow"]
            counts[lod]+=tri
    assert seen==set(parts)
for p in parts.values():
    assert all(p.get(x) for x in ["id","en","zh","py","th","desc","side","layer","region"])
    assert any("\u0e01"<=ch<="\u0e5b" for ch in p["th"])
    assert any("\u4e00"<=ch<="\u9fff" for ch in p["zh"])
    assert not any("\u4e00"<=ch<="\u9fff" for ch in p["py"])
    assert any(unicodedata.combining(ch) for ch in unicodedata.normalize("NFD",p["py"]))
assert counts=={"high":984688,"low":219701}
print(f"Verified {len(parts)} localized surfaces in {len(spec['chunks'])*2} regional GLBs: {dict(counts)} triangles.")
