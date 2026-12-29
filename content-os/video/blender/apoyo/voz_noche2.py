"""Pista de voz de «7 noches para salvar este bar» (parte 2): recorta cada frase, la iguala de volumen y la coloca en su segundo."""
import subprocess, json, re, os
S=os.environ.get('NOCHE2','/tmp/claude-0/s/395794575478/scratchpad/noche2/'); V=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../voces/siete_noches2')
T={k:json.load(open(S+k+'.json')) for k in ('j1','j2','o1','o2','a','c','d')}
# toma, primera palabra, nº de palabras, tempo, segundo, quién, dB
P=[('j1',0,2,1.0,.12,'a',2),('j1',2,5,1.0,1.62,'a',1),('j1',7,1,1.0,3.95,'a',0),('j1',8,1,1.0,5.1,'a',0),('j1',9,1,1.0,6.6,'a',0),('j1',10,2,1.0,7.75,'a',0),
('o1',0,1,1.0,13.2,'h',1),('o1',1,1,1.05,14.2,'h',1),('o1',2,3,1.05,15.35,'h',1),('o1',5,5,1.05,16.6,'h',1),('o1',10,2,1.0,18.55,'h',0),('o1',12,3,1.0,19.75,'h',1),
('j1',12,1,1.0,22.0,'a',-1),('j1',13,2,1.0,22.85,'a',-1),('j1',15,5,1.0,25.1,'a',-2),('j1',20,5,1.0,27.65,'a',-2),
('a',0,3,1.0,31.15,'n',0),('a',3,4,1.0,33.05,'n',0),('a',7,5,1.0,34.75,'n',0),('c',0,4,1.0,40.82,'a',0),('c',4,8,1.0,42.15,'a',1),
('d',0,5,1.08,50.08,'a',2),('d',5,9,1.08,52.15,'a',2),('d',14,6,1.05,56.08,'a',1)]   # de 50 en adelante: el arranque nuevo (montaje_noche2b.py lo coloca al principio)
FIN=59
def rms(f,a,b):
    e=subprocess.run(['ffmpeg','-ss',str(a),'-t',str(b-a),'-i',S+f+'.mp3','-af','silenceremove=stop_periods=-1:stop_duration=0.08:stop_threshold=-45dB,volumedetect','-f','null','-'],capture_output=True,text=True).stderr; return float(re.search(r'mean_volume: (\S+)',e)[1])
fi,ins,out=[],[],[]
for k,(f,i,n,tp,t,q,vol) in enumerate(P):
    w=T[f][i:i+n]; a=max(0,w[0][1]-.04); b=w[-1][2]+.1
    if i: a=max(a,T[f][i-1][2]+.005)
    if i+n<len(T[f]): b=min(b,T[f][i+n][1]-.005)
    g=min(18,-17-rms(f,a,b))+vol; t0=max(0,t-(w[0][1]-a)/tp); d=(b-a)/tp; ins+=['-i',S+f+'.mp3']
    fi.append(f'[{k}:a]aresample=44100,atrim={a:.3f}:{b:.3f},asetpts=PTS-STARTPTS,atempo={tp},volume={g:.1f}dB,alimiter=limit=0.8:level=0,afade=t=in:d=0.01,afade=t=out:st={max(0,d-.05):.3f}:d=0.05,asetpts=N/SR/TB,adelay={int(t0*1000)}:all=1[s{k}]')
    out+=[{'p':p,'t':round(t0+(x-a)/tp,3),'fin':round(t0+(y-a)/tp,3),'q':q} for p,x,y in w]; print(q,round(t,2),round(t0+d,2),round(g,1),' '.join(p for p,_,_ in w))
fi.append(''.join(f'[s{k}]' for k in range(len(P)))+f'amix=inputs={len(P)}:normalize=0,alimiter=limit=0.89:level=0,apad=whole_dur={FIN}[o]')
subprocess.run(['ffmpeg','-y','-v','error',*ins,'-filter_complex',';'.join(fi),'-map','[o]','-ac','1','-t',str(FIN),S+'voz.wav'],check=True); subprocess.run(['ffmpeg','-y','-v','error','-i',S+'voz.wav','-b:a','192k',V+'.mp3'],check=True)
json.dump(out,open(V+'.json','w'),ensure_ascii=False,indent=1); open(V+'.txt','w').write(' '.join(x['p'] for x in out))
