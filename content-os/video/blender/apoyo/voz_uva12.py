"""Pista de voz de «No te comas la última uva» (parte 1): recorta cada frase de las tomas, la iguala de volumen y la coloca en su segundo."""
import subprocess, json, re, os
S=os.environ.get('UVA12','/tmp/claude-0/s/395794575478/scratchpad/uva12/'); V=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../voces/ultima_uva1')
T={k:json.load(open(S+k+'.json')) for k in ('n1','n2','h1','h2','y')}
# toma, primera palabra, nº de palabras, tempo, segundo, quién, subtítulo, dB, tono (semitonos)
P=[('n1',0,4,1.0,.05,'n',1,3,0),('n2',4,3,1.12,1.72,'z',1,0,0),('n2',7,3,1.08,2.88,'z',1,0,0),('n1',10,9,1.0,4.15,'n',1,1,0),
('y',0,3,1.0,6.45,'y',1,1,0),('n1',19,7,1.0,8.85,'z',1,1,0),('h2',0,3,1.0,11.5,'h',1,1,0),
('h2',3,5,1.0,14.2,'h',1,0,0),('h2',8,3,1.0,16.4,'h',1,1,0),('h2',11,4,1.0,17.3,'h',1,1,0),
('n1',26,4,1.0,19.6,'z',1,3,0),('n1',30,2,1.0,22.65,'n',1,1,0),('n1',32,3,1.0,25.15,'n',1,0,0),('h2',15,3,1.0,26.2,'h',1,1,0),
('h2',18,6,1.0,28.35,'h',1,2,0),
('h1',24,2,1.0,31.45,'t',1,0,0),('h2',24,2,1.0,31.47,'x',0,-4,-3),('h2',24,2,1.04,31.44,'x',0,-6,4),('y',3,2,1.0,31.43,'x',0,-2,0),('y',3,2,1.05,31.5,'x',0,-6,-5),('h1',24,2,1.05,31.5,'x',0,-6,7),
('n1',35,3,1.0,34.35,'n',1,1,0),('n1',38,5,1.0,35.5,'n',1,1,0),('n1',43,2,1.0,37.35,'n',1,2,0)]
FIN=40.0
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
