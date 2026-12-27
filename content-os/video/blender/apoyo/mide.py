import json,subprocess,numpy as np,sys
D='/home/user/Generador-de-Presupuestos-Contratos/content-os/video/'; B='/tmp/claude-0/s/395794575478/scratchpad/bar/'
subprocess.run([sys.executable,D+'blender/montaje.py','sonido',B+'negro.mp4',B+'fondo.mp4','x'],check=True)
l=lambda f: np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','16000','-af','highpass=f=200','-f','f32le','-'],capture_output=True).stdout,np.float32)
r=l(B+'fondo.mp4'); v=l(D+'voces/salva1.mp3'); db=lambda x:10*np.log10(np.mean(x**2)+1e-9); mal=[]; ds=[]
for w in json.load(open(D+'voces/salva1.json')):
    a,b=int(w['t']*16000),int(max(w['fin'],w['t']+.15)*16000); d=float(db(v[a:b])-db(r[a:b])); ds.append(d)
    if d<8: mal.append((w['p'],round(w['t'],2),round(d,1)))
print('media',round(np.mean(ds),1),'mal',mal); print([round(float(db(r[i:i+32000]))) for i in range(0,len(r),32000)])
