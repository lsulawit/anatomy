# Release verification

Software was run from the shipped dist tree over HTTP. The managed Chrome preview initially reported WebGL 2 unavailable. A software triangle rasterizer was integrated and tested separately with WebGL expressly disabled. Both rendering paths read the bundled anatomical GLBs.

| Actual test | Observed outcome |
| --- | --- |
| Node release build and validation | Passed syntax, catalog, mesh bounds, names, SHA integrity, mesh counts, motion references and deterministic offline index checks. |
| Worker protocol tests | Passed install under a subpath, offline shell, lazy asset fetch, integrity failure handling and resumable download. In Chromium, service-worker registration and cached model counts were also verified. |
| Desktop browser, 1440 × 960 | Chromium using ANGLE/SwiftShader loaded Écorché and displayed a selected pectoral component. Isolation toggle, 67 emote, playback, frame step, male/female switching, clipping control, reset, retina search and Academy opening all completed. No application page errors or console errors in the run. |
| Tablet layout, 820 × 1180 | Chromium with WebGL disabled drew the source triangle model and its anatomical label. No horizontal document overflow or console errors. |
| Phone layout, 390 × 844 | Chromium with WebGL disabled drew the model, inspector and study controls. No horizontal document overflow or console errors. |
| Software picking and animation | A pointer click on the rendered figure changed the selected structure. A squat advanced, paused and showed elapsed time. Male/female comparison opened two canvases. Clinical and TCM navigation completed. No page errors in this run. |
| Clinical and vocabulary | Managed Chrome showed the normal/pathology switch for the superior cluneal case, TCM selectors and local tutor reply for a pectoralis-major attachment query. |
| Packaged coverage | 895 mesh instances across 3 specimens, 29 regional packs and 58 GLBs, including low/high geometry. Validated 300 curriculum terms and 36 movement clips. |

Five browser screenshots are in docs/screenshots. Desktop and Motion Lab captures use the WebGL path. Tablet and Mobile captures use the software path. The anatomy renders in all four come from model geometry. Academy images are identified separately as quiz plates.

Tests used Chromium with synthetic viewport sizes on Linux. Physical iPad, Apple Pencil pressure, iOS Safari, Android hardware, device-specific frame rates, voice availability and production GitHub Pages execution were not verified. Offline behavior depends on origin storage quotas and retention. Clinical comparisons use notes/landmarks on a reference body, without patient pathology volumes. Motion uses educational rigging and approximate skin deformation, without validated muscle forces or patient range measurements.
