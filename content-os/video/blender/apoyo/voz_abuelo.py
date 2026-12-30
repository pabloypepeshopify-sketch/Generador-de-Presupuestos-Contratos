"""Pista de voz de «Nos hemos dejado al abuelo»: recorta cada frase de las tomas, la iguala de volumen y la coloca en su segundo."""
import subprocess, json, re, os
S=os.environ.get('ABUELO','/tmp/claude-0/s/395794575478/scratchpad/abu/'); V=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../voces/abuelo')
T={k:json.load(open(S+k+'.json')) for k in ('m1','m2','a1','a2','p','n')}
# toma, primera palabra, nº de palabras, tempo, segundo, quién, subtítulo, dB, tono (semitonos)
P=[('m2',0,8,1.0,.05,'m',1,2,0),('m2',8,4,1.0,2.1,'m',1,0,0),('p',0,2,1.0,3.27,'p',1,0,0),('n',0,6,1.1,4.6,'n',1,0,0),
('m1',12,2,1.0,7.8,'m',1,-1,0),('m1',14,3,1.0,9.12,'m',1,-1,0),('m1',17,1,1.0,10.38,'m',1,0,0),('n',6,3,1.0,11.45,'n',1,0,0),
('a1',0,3,1.0,12.72,'a',1,2,0),
('p',2,2,1.22,14.35,'x',0,-7,0),('n',9,2,1.2,14.35,'x',0,-9,0),('p',2,2,1.2,14.38,'x',0,-10,-4),('p',2,2,1.24,14.33,'x',0,-10,5),
('a1',3,3,1.0,16.42,'a',1,0,0),('a1',6,8,1.0,17.82,'a',1,0,0),('a1',14,2,1.0,19.75,'a',1,0,0),('a1',16,1,1.0,21.0,'a',1,0,0),('a1',17,4,1.0,22.45,'a',1,0,0),
('m2',18,2,1.0,23.92,'m',1,0,0),
('p',2,1,1.15,25.15,'x',0,-8,0),('n',9,1,1.13,25.15,'x',0,-10,0),('p',2,1,1.13,25.17,'x',0,-10,-4),
('m2',20,1,1.0,26.55,'m',1,1,0),('m2',21,1,1.0,27.4,'m',1,0,0),('a1',21,3,1.0,29.1,'a',1,0,0),('m1',22,6,1.0,30.35,'m',1,0,0),('a1',24,2,1.0,32.35,'a',1,0,0),
('a1',26,5,1.0,33.35,'a',1,0,0),('a1',31,1,1.0,35.02,'a',1,1,0),('a1',32,3,1.0,35.85,'a',1,0,0),
('a1',35,2,1.0,37.35,'t',1,-2,0),('m2',28,2,1.0,37.35,'x',0,-4,0),('p',5,2,1.0,37.36,'x',0,-4,0),('n',12,2,1.0,37.34,'x',0,-6,0),
('a1',37,1,1.0,39.35,'a',1,0,0),('a1',38,3,1.0,40.2,'a',1,0,0)]
FIN=42.4
def rms(f,a,b):
    e=subprocess.run(['ffmpeg','-ss',str(a),'-t',str(b-a),'-i',S+f+'.mp3','-af','silenceremove=stop_periods=-1:stop_duration=0.08:stop_threshold=-45dB,volumedetect','-f','null','-'],capture_output=True,text=True).stderr; return float(re.search(r'mean_volume: (\S+)',e)[1])
fi,ins,out=[],[],[]
for k,(f,i,n,tp,t,q,sub,vol,st) in enumerate(P):
    w=T[f][i:i+n]; a=max(0,w[0][1]-.03); b=w[-1][2]+.05
    if i+n<len(T[f]): b=min(b,T[f][i+n][1]-.005)
    g=min(16,-17-rms(f,a,b))+vol; t0=max(0,t-.03/tp); d=(b-a)/tp; ins+=['-i',S+f+'.mp3']; r=2**(st/12)
    tono=f'asetrate={int(44100*r)},aresample=44100,atempo={1/r:.4f},' if st else ''
    fi.append(f'[{k}:a]aresample=44100,atrim={a:.3f}:{b:.3f},asetpts=PTS-STARTPTS,{tono}atempo={tp},volume={g:.1f}dB,alimiter=limit=0.8:level=0,afade=t=in:d=0.01,afade=t=out:st={max(0,d-.05):.3f}:d=0.05,asetpts=N/SR/TB,adelay={int(t0*1000)}:all=1[s{k}]')
    if sub: out+=[{'p':re.sub('¡¡','¡',re.sub('!!','!',p)),'t':round(t0+(x-a)/tp,3),'fin':round(t0+(y-a)/tp,3),'q':q} for p,x,y in w]
    print(q,round(t,2),round(t0+d,2),' '.join(p for p,_,_ in w))
fi.append(''.join(f'[s{k}]' for k in range(len(P)))+f'amix=inputs={len(P)}:normalize=0,alimiter=limit=0.89:level=0,apad=whole_dur={FIN}[o]')
subprocess.run(['ffmpeg','-y','-v','error',*ins,'-filter_complex',';'.join(fi),'-map','[o]','-ac','1','-t',str(FIN),S+'voz.wav'],check=True); subprocess.run(['ffmpeg','-y','-v','error','-i',S+'voz.wav','-b:a','192k',V+'.mp3'],check=True)
out.sort(key=lambda x:x['t']); json.dump(out,open(V+'.json','w'),ensure_ascii=False,indent=1); open(V+'.txt','w').write(' '.join(x['p'] for x in out))
