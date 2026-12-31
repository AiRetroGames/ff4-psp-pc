import re,numpy as np
t=open('run/s1.txt').read(); cam={}
for m in re.finditer(r'(T1\d\d) .*?name (\S+) .*?cam (-?[\d.]+),(-?[\d.]+)',t): cam[m[1]]=(m[2],int(float(m[3])),int(float(m[4])))
rd=lambda f:np.frombuffer(open(f,'rb').read()[-480*272:],'u1').reshape(272,480)
bad=[];moves=0
for i in range(100,169):
    a,b=cam.get(f'T{i}'),cam.get(f'T{i+1}')
    if not a or not b or a[0]!=b[0]: continue
    A,B=rd(f'run/t-s1/q{i}.pgm'),rd(f'run/t-s1/q{i+1}.pgm'); dx,dy=b[1]-a[1],b[2]-a[2]; moves+=dx!=0 or dy!=0
    if abs(dx)>40 or abs(dy)>40: print('jump',i,dx,dy); continue
    x0,x1=max(0,dx),min(480,480+dx); y0,y1=max(0,dy),min(272,272+dy); U=A[y0:y1,x0:x1]; V=B[y0-dy:y1-dy,x0-dx:x1-dx]; ok=(U!=3)&(V!=3)&(U!=4)&(V!=4); bad.append(int(((U!=V)&ok).sum()))
print('town: pictures',len(bad),'moved',moves,'dots that changed kind while scrolling: worst',max(bad or [-1]),bad[:20])
W=[rd(f'run/t-s1/w{i}.pgm') for i in range(100,160)]; print('world: share of raised dots',[round(float((w==1).mean()),3) for w in W[::6]],'changed dots',[int((a!=b).sum()) for a,b in zip(W,W[1:])][::4])
