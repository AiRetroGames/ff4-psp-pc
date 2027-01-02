import re,numpy as np
t=open('run/scroll.txt').read(); cam={m[1]:(m[2],int(float(m[3])),int(float(m[4]))) for m in re.finditer(r'T (\w+) .*?name (\S+) .*?cam (-?[\d.]+),(-?[\d.]+)',t)}
rd=lambda n:np.frombuffer(open(f'run/out/{n}.raw','rb').read()[-480*272:],'u1').reshape(272,480)
for l in 'abcd':
    bad=[];moved=0;name=''
    for i in range(100,147):
        a,b=cam.get(f'{l}{i}'),cam.get(f'{l}{i+1}')
        if not a or not b or a[0]!=b[0]: continue
        name=a[0]; A,B=rd(f'{l}{i}'),rd(f'{l}{i+1}'); dx,dy=b[1]-a[1],b[2]-a[2]; moved+=bool(dx or dy)
        x0,x1,y0,y1=max(0,dx),min(480,480+dx),max(0,dy),min(272,272+dy); U=A[y0:y1,x0:x1]; V=B[y0-dy:y1-dy,x0-dx:x1-dx]; bad.append(int(((U!=V)&~np.isin(U,(3,4))&~np.isin(V,(3,4))).sum()))
    print(l,name,'pictures',len(bad),'moved',moved,'dots that changed kind, worst:',max(bad or [-1]),'of',480*272,bad[:8])
