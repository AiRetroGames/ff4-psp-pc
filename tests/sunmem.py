import numpy as np
R={n:np.fromfile(f'run/out/m-{n}.raw','u1') for n in 'a b ON1 c ON2 d'.split()}
for n,r in R.items():
    d=np.flatnonzero(r!=R['a']); g=np.split(d,np.flatnonzero(np.diff(d)>32)+1) if len(d) else []
    print(n,len(r),'bytes, differ from a:',len(d),[f'{0x08800000+x[0]:x}+{x[-1]-x[0]+1}' for x in g][:20])
