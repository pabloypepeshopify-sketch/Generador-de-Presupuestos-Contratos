# tira.py salida toma paso [ancho]: todos los cuadros de una toma ya montados sobre su fondo, para buscar cosas que se atraviesan
import cv2,numpy as np,json,sys
out,n,paso=sys.argv[1],sys.argv[2],int(sys.argv[3]); I=json.load(open(f'cap/{n}/pos.json')); O=[]; F=I.get('fondos') or [0]; B=[cv2.imread(f'cap/{n}/lejos{k or ""}.png') for k in range(len(F))]
for i,q in enumerate(I['cuadros']):
    if i%paso: continue
    k=max(j for j,f in enumerate(F) if q['t']>=f or j==0); W,H=360,640; im=cv2.resize(B[k],(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)
    a=cv2.imread(f'cap/{n}/'+(q['f'] or 'no'),-1)
    if a is not None:
        full=np.zeros((q['h'],q['w'],4),np.uint8); X,Y=round(q['x']*q['w']),round(q['y']*q['h']); h,w=a.shape[:2]; full[Y:Y+h,X:X+w]=a[:q['h']-Y,:q['w']-X]; f=cv2.resize(full,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32); al=f[...,3:]/255; im=im*(1-al)+f[...,:3]*al
    im=im.clip(0,255).astype(np.uint8).copy(); cv2.putText(im,f'{q["t"]:.2f}',(6,24),0,.7,(255,255,255),3); cv2.putText(im,f'{q["t"]:.2f}',(6,24),0,.7,(0,0,0),1); O.append(im.astype(np.uint8))
c=8
while len(O)%c: O.append(np.zeros_like(O[0]))
cv2.imwrite(out,np.vstack([np.hstack(O[i:i+c]) for i in range(0,len(O),c)]),[1,88])
