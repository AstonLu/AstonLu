#!/bin/sh
# Renders the four hero variants into ../repo/assets. Needs Chrome, python3 + Pillow, img2webp.
set -e
cd "$(dirname "$0")"
work=$(mktemp -d)
for theme in light dark; do
  bg=ffffff; [ $theme = dark ] && bg=0d1117
  for layout in desktop mobile; do
    n=$theme; [ $layout = mobile ] && n=mobile-$theme
    node frames.mjs "$PWD/render.html" "$work/raw-$n" "theme=$theme&layout=$layout" 24
    python3 clean.py "$work/raw-$n" "$work/$n" $bg
    img2webp -loop 0 -kmin 4 -kmax 6 -lossy -q 78 -m 4 -d 42 "$work/$n"/f*.png -o ../../assets/c-hero3d-$n.webp >/dev/null
    cp "$work/$n/f0192.png" ../../assets/c-hero3d-$n-still.png
  done
done
rm -rf "$work"
