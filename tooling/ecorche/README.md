# Rebuilding the regional Écorché assets

The static website already contains these assets. Rebuilding is optional. From the repository root, install Python 3, Node, NumPy, SciPy, VTK 9.3 and pypinyin 0.55. Then run the following.

```sh
python -m pip install numpy scipy vtk==9.3.1 pypinyin==0.55.0
curl --fail --location --output /tmp/lucky-ecorche-source.glb https://raw.githubusercontent.com/Charleeh/ecorche/320805e06aee51e2e6f6b22533eb2a59d43f2d4d/model/ecorche.glb
python tooling/ecorche/build.py /tmp/lucky-ecorche-source.glb
python tooling/ecorche/verify.py
```

The build stops on an upstream SHA-256 mismatch. It preserves part identity and high-detail source indices, creates a smaller geometry per original part, writes regional GLBs, and localises the index from the project's original atlas and hand-authored specialist names. Pinyin is generated in accented syllables and checked for common anatomical readings. `names.tsv` supplies the exact translations; its optional final column links the part to the existing lesson topic. `labels.py` combines these with side, tooth, digit and vertebral qualifiers.

Selected source names are group labels. For example, the auricular cartilage object includes both sides, the hand lumbricals can form one selectable set, and the pectoral muscle is divided into multiple heads. See the [credits](../../dist/models/ecorche/NOTICE.md).
