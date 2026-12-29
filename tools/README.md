# Rebuilding the profile

Needs Node 22+, Google Chrome (macOS path), Python 3 with Pillow, and `img2webp`.

| Change | Run |
| --- | --- |
| Card text or layout, README text | `node tools/build.mjs` |
| A site changed its look | `node tools/shots.mjs && python3 tools/resize.py && node tools/build.mjs` |
| The 3D hero | `tools/hero3d/encode.sh` |

`README.md` is generated: edit `tools/build.mjs`, not the README. Check the new screenshots before committing. The contribution graph updates itself (`.github/workflows/contrib.yml`).
