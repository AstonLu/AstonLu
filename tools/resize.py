# pages/<site>-<n>.png -> source/<site>-<n>.jpg (the cards number pages 1..n). Needs Pillow.
import pathlib
from PIL import Image
here = pathlib.Path(__file__).parent
names = {"tokenburn-3": "tokenburn-2"}
for f in sorted((here / "pages").glob("*.png")):
    out = here / "source" / (names.get(f.stem, f.stem) + ".jpg")
    Image.open(f).convert("RGB").resize((900, 450), Image.LANCZOS).save(out, quality=80, optimize=True)
