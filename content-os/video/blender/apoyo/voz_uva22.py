"""Pista de voz de «No te comas la última uva» (parte 2): recorta cada frase de las tomas, la iguala de volumen y la coloca en su segundo."""
import subprocess, json, re, os
S=os.environ.get('UVA22','/tmp/claude-0/s/395794575478/scratchpad/uva22/'); V=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../voces/ultima_uva2')
T={k:json.load(open(S+k+'.json')) for k in ('n1','n2','h1','h2','y')}
# toma, primera palabra, nº de palabras, tempo, segundo, quién, subtítulo, dB, tono (semitonos)
P=[('n1',0,7,1.0,.06,'n',1,2,0),('n1',7,7,1.0,2.28,'n',1,2,0),
('h2',0,1,1.0,5.0,'h',1,-1,0),('h1',1,3,1.0,6.3,'h',1,1,0),('n1',14,3,1.0,7.65,'n',1,1,0),
('h1',4,5,1.0,9.1,'h',1,1,0),('n1',17,4,1.0,10.2,'n',1,1,0),('h1',9,2,1.0,11.05,'h',1,1,0),('n1',21,2,1.0,11.62,'n',1,1,0),('h1',11,2,1.0,12.06,'h',1,1,0),('n1',23,2,1.0,12.62,'n',1,2,0),
('n1',25,3,1.08,13.4,'z',1,1,0),('n1',28,3,1.0,14.78,'z',1,1,0),('n1',31,3,1.0,16.1,'n',1,3,0),
('y',0,1,1.0,17.72,'y',1,1,0),('y',1,3,1.0,18.12,'y',1,1,0),
('h1',13,1,.92,21.25,'h',1,2,0),('h2',13,1,.95,22.45,'p',0,1,-4),
('n1',34,2,1.0,26.2,'n',1,1,0),('n1',36,4,1.0,27.3,'n',1,1,0),('h1',14,1,1.0,28.75,'h',1,1,0),('h1',15,1,1.0,29.45,'h',1,1,0),
('n1',40,3,1.0,32.75,'n',1,3,0),('n1',43,5,1.0,34.0,'n',1,3,0),('n1',48,4,1.0,35.75,'n',1,1,0)]
FIN=39.0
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
