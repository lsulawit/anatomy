#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p models
fetch(){ local url="$1" dest="$2"; curl --fail --location --retry 2 --connect-timeout 20 "$url" -o "$dest.tmp"; python3 - "$dest.tmp" <<'PY'
import sys,struct,os
p=sys.argv[1]
with open(p,'rb') as f: h=f.read(12)
assert len(h)==12 and h[:4]==b'glTF' and struct.unpack('<I',h[4:8])[0]==2 and struct.unpack('<I',h[8:12])[0]==os.path.getsize(p), 'Invalid GLB'
PY
 mv "$dest.tmp" "$dest"; }
fetch 'https://cdn.jsdelivr.net/gh/Charleeh/ecorche@main/model/ecorche.meshopt.glb' models/ecorche.meshopt.glb || fetch 'https://raw.githubusercontent.com/Charleeh/ecorche/main/model/ecorche.meshopt.glb' models/ecorche.meshopt.glb || echo 'Écorché unavailable'
fetch 'https://cdn.jsdelivr.net/npm/open-anatomy-3d@0.1.0/models/anatomy-male.glb' models/anatomy-male.glb || echo 'Male GLB unavailable'
fetch 'https://cdn.jsdelivr.net/npm/open-anatomy-3d@0.1.0/models/anatomy-female.glb' models/anatomy-female.glb || echo 'Female GLB unavailable'
