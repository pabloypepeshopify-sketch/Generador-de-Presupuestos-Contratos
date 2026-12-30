import cv2,numpy as np,sys,glob
B='/tmp/claude-0/s/395794575478/scratchpad/bar/'
for n in sys.argv[1:]:
    t=0
    for f in sorted(glob.glob(B+f'cap_ori/{n}/m*.png')):
        m=cv2.imread(f,-1); h,w=m.shape[:2]; k=((m[...,:3].max(2)<7)&(m[...,3]>200)).astype(np.uint8); num,lab,st,c=cv2.connectedComponentsWithStats(k); o=np.zeros((h,w),np.uint8)
        for i in range(1,num):
            if st[i][4]>=20 and .48<c[i][1]/h<.7: o|=(lab==i).astype(np.uint8)
        if o.sum():
            t+=1; o=cv2.dilate(o,np.ones((11,11),np.uint8)); r=cv2.inpaint(m[...,:3],o,7,cv2.INPAINT_TELEA); s=cv2.GaussianBlur(o.astype(np.float32),(0,0),2)[...,None]; g=np.random.default_rng(1).normal(0,2,(h,w,1)); m[...,:3]=np.clip(m[...,:3]*(1-s)+(r*.93+g)*s,0,255)
        cv2.imwrite(f.replace('cap_ori','cap'),m)
    print(n,t)
