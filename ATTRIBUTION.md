# Model and library attribution

The web app attempts to load the following public model assets at runtime or via the optional GitHub Pages Actions workflow. The ZIP itself includes only Lucky Anatomy source, schematic geometry and the fetch scripts, not the third-party GLB files.

- **Écorché** (https://github.com/Charleeh/ecorche), CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/). Based on BodyParts3D, © The Database Center for Life Science, CC BY 4.0, and Z-Anatomy by Gauthier Kervyn, CC BY-SA 4.0. Original notices and changes: https://github.com/Charleeh/ecorche/blob/main/ATTRIBUTION.md . The runtime normalizes mesh positions and applies approximate kinematic skinning; any redistributed derivatives of this geometry remain CC BY-SA 4.0.
- **Open Anatomy 3D** (https://github.com/MervinR07/open-anatomy-3d), model data CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Adapted from BodyParts3D © DBCLS, HuBMAP Human Reference Atlas reference organs and MakeHuman (CC0). Original notices: https://github.com/MervinR07/open-anatomy-3d/blob/main/ATTRIBUTION.md . Runtime normalization and approximate kinematic skinning added by Lucky Anatomy.
- **Three.js r170** (https://github.com/mrdoob/three.js), MIT; optional GitHub Pages workflow retains upstream LICENSE. Meshopt decoder is from the Three.js distribution (upstream license headers retained).
- Terminology references: FIPAT/IFAA Terminologia Anatomica; OpenStax Anatomy and Physiology 2e. Thai, Chinese and pinyin atlas text is an educational study aid and has not been clinically validated.
