# bocas.py salida toma…: recorte de cada cabeza en todos los cuadros, para cazar bocas mal hechas
import cv2,numpy as np,json,sys
R=[]; F=[]
for n in sys.argv[2:]:
    I=json.load(open(f'cap/{n}/pos.json'))
    for i,q in enumerate(I['cuadros']):
        a=cv2.imread(f'cap/{n}/'+(q['f'] or 'no'),-1)
        if a is None: continue
        cs=q.get('cab') or [[I['W']*.5,I['H']*.3]]
        s=q['w']/I['W']
        for c in cs[:1] if n in ('s02','s08') else cs:
            x,y=c[0]*s-q['x']*q['w'],c[1]*s-q['y']*q['h']; r=.17*q['w'] if len(cs)>1 else .24*q['w']; x0,y0=int(x-r),int(y+r*float(__import__('os').environ.get('BAJA','.35'))); b=np.full((int(r*1.6),int(2*r),3),110,np.float32); h,w=a.shape[:2]
            X0,X1,Y0,Y1=max(0,x0),min(w,x0+b.shape[1]),max(0,y0),min(h,y0+b.shape[0])
            if X1-X0<r*.8 or Y1-Y0<r*.8: continue
            p=a[Y0:Y1,X0:X1].astype(np.float32); al=p[...,3:]/255; b[Y0-y0:Y1-y0,X0-x0:X1-x0]=b[Y0-y0:Y1-y0,X0-x0:X1-x0]*(1-al)+p[...,:3]*al
            t=cv2.resize(b,(160,128),interpolation=cv2.INTER_AREA).astype(np.uint8).copy(); cv2.putText(t,f'{n[1:]}.{i}',(2,12),0,.42,(0,0,0),1); F.append(t)
c=16
while len(F)%c: F.append(np.zeros_like(F[0]))
print(len(F)); cv2.imwrite(sys.argv[1],np.vstack([np.hstack(F[i:i+c]) for i in range(0,len(F),c)]),[1,88])
