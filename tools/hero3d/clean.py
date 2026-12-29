# Flatten the faint fringe around the page colour so inter-frame compression leaves no ghost blocks.
import sys,glob,os
from PIL import Image, ImageChops
src,dst,bg=sys.argv[1],sys.argv[2],tuple(bytes.fromhex(sys.argv[3]))
os.makedirs(dst,exist_ok=True)
for f in sorted(glob.glob(src+"/f*.png")):
    im=Image.open(f).convert("RGB"); d=ImageChops.difference(im,Image.new("RGB",im.size,bg))
    r,g,b=d.split(); m=ImageChops.lighter(ImageChops.lighter(r,g),b)
    k=m.point(lambda v:0 if v<=3 else 255 if v>=12 else int((v-3)*255/9))
    Image.composite(im,Image.new("RGB",im.size,bg),k).save(dst+"/"+os.path.basename(f),compress_level=1)
