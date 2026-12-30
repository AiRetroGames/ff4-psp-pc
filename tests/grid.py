import sys
from PIL import Image
# grid.py out.png columns pictures...
L=[Image.open(f).convert('RGB') for f in sys.argv[3:]];c=int(sys.argv[2]);w=max(i.width for i in L);h=max(i.height for i in L);o=Image.new('RGB',(w*c,h*((len(L)+c-1)//c)))
for n,i in enumerate(L):o.paste(i,(n%c*w,n//c*h))
o.save(sys.argv[1])
