# Écorché teaching specimen

Écorché by Charleeh is distributed under Creative Commons Attribution-ShareAlike 4.0 International. It is based on BodyParts3D, © The Database Center for Life Science, licensed under CC Attribution 4.0 International, and Z-Anatomy by Gauthier Kervyn, licensed under CC BY-SA 4.0. The Z-Anatomy export used by Écorché came through BodyExplorer by Johan Bellander. The original source includes its own credit and modification history in [UPSTREAM-ATTRIBUTION.md](UPSTREAM-ATTRIBUTION.md). [Licence](CC-BY-SA-4.0.txt) · [Creative Commons licence summary](https://creativecommons.org/licenses/by-sa/4.0/).

The model file used here was `model/ecorche.glb` in commit `320805e06aee51e2e6f6b22533eb2a59d43f2d4d`. Its SHA-256 is `9744d3dffced835961104447d23a781ad469588289ce322d84d000e0d498326c`. [Pinned source](https://github.com/Charleeh/ecorche/tree/320805e06aee51e2e6f6b22533eb2a59d43f2d4d) · [BodyParts3D licensing](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html) · [Z-Anatomy](https://github.com/Z-Anatomy/The-blend).

## Changes made by Lucky Anatomy

- Baked the GLB coordinate scale into metre positions, expanded quantized normals and retained the source's surface colours. The vertex colours encode an illustrative tissue/tendon tint and ambient shading. They do not measure fibre direction or muscle force.
- Repacked 634 independently named surfaces as regional glTF 2.0 binaries. Each high-detail file retains its source triangles. Low-detail versions use per-mesh quadric-error decimation and transferred normals and colours. Both levels retain all 634 selectable objects.
- Added Chinese, tone-marked pinyin, Thai, region and tissue metadata. Kept the original English and FMA identifier where supplied. A curriculum reference with `termRelation: component` links a region, group or parent muscle to a more specific mesh.
- The application can pose and colour this dataset at runtime for teaching. Resting geometry is the upstream anatomical atlas. Pose weights and joint angles are visual estimates.
- Each regional mesh, associated geometry manifest and their adaptations are distributed under **CC BY-SA 4.0**. The separately loaded Open Anatomy 3D atlas has its own credits and licence.

## Geometry coverage

One adult male musculoskeletal study. It includes 272 objects in the original skeleton layer, 159 in the deep-muscle layer and 203 in the superficial-muscle layer. Some objects in those layers represent fascia, tendon, eye surfaces, cartilage or teeth. A layer count is not a muscle count. The lower-resolution atlas contains 219,701 triangles and the higher-resolution atlas contains 984,688 triangles.

The public source combines teaching datasets, and some surfaces were adjusted, simplified or mirrored by its authors. Left–right viewing compares the represented geometry, not anatomical variability. This dataset contributes selected connective tissue and the cornea and sclera, while the other available specimen sets supply visceral anatomy. Translations are study labels and have not undergone a bilingual medical terminology audit.
