"""Pista de voz de «Si yo tuviera un bar»: recorta cada frase, la iguala de volumen y la coloca en su segundo."""
import subprocess, json, re, os
S=os.environ.get('BAR4','/tmp/claude-0/s/395794575478/scratchpad/bar4/'); V=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../voces/si_yo_tuviera_un_bar')
T={k:json.load(open(S+'voz/'+k+'.json')) for k in ('rodrigo','abuela','joven')}; r,a,j='rodrigo','abuela','joven'
# toma, primera palabra, nº de palabras, tempo, segundo, quién, dB   (r = el que se imagina su bar, y = abuela, k = jóvenes)
P=[(r,0,5,1.0,.05,'r',0),(r,5,4,1.0,1.55,'r',1),(r,9,7,1.05,3.02,'r',0),(r,16,7,1.05,4.85,'r',0),(r,23,3,1.05,7.0,'r',0),(r,26,4,1.05,8.3,'r',0),(r,30,4,1.05,10.0,'r',0),(r,34,1,1.0,11.75,'r',0),(r,35,6,1.05,12.42,'r',0),(r,41,6,1.05,13.97,'r',0),(r,47,4,1.05,15.62,'r',0),(r,51,3,1.0,16.85,'r',0),
(r,54,3,1.05,17.9,'r',0),(r,57,2,1.0,19.25,'r',0),(r,59,4,1.05,20.1,'r',0),(r,63,2,1.0,21.97,'r',0),(j,0,1,1.0,23.0,'k',1),(a,0,1,1.0,24.2,'y',1),(a,1,3,1.1,25.3,'y',1),(r,65,3,1.0,26.75,'r',0),(r,68,6,1.0,27.78,'r',0),(r,74,7,1.05,29.5,'r',0),(j,1,5,1.2,31.25,'k',1),(j,6,1,1.0,33.5,'k',0),
(r,81,5,1.05,34.02,'r',0),(r,86,2,1.0,35.9,'r',0),(r,88,5,1.05,36.7,'r',0),(r,93,6,1.05,37.86,'r',0),(r,99,3,1.0,39.45,'r',0),(r,102,9,1.05,40.3,'r',0),(r,111,3,1.0,42.7,'r',0),(r,114,2,1.0,43.65,'r',1),(r,116,4,1.0,44.86,'r',0)]
FIN=47
def rms(f,a,b):
    e=subprocess.run(['ffmpeg','-ss',str(a),'-t',str(b-a),'-i',S+'voz/'+f+'.mp3','-af','silenceremove=stop_periods=-1:stop_duration=0.08:stop_threshold=-45dB,volumedetect','-f','null','-'],capture_output=True,text=True).stderr; return float(re.search(r'mean_volume: (\S+)',e)[1])
fi,ins,out=[],[],[]
for k,(f,i,n,tp,t,q,vol) in enumerate(P):
    w=T[f][i:i+n]; a=max(0,w[0][1]-.04); b=w[-1][2]+.1
    if i: a=max(a,T[f][i-1][2]+.005)
    if i+n<len(T[f]): b=min(b,T[f][i+n][1]-.005)
    g=min(18,-17-rms(f,a,b))+vol; t0=max(0,t-(w[0][1]-a)/tp); d=(b-a)/tp; ins+=['-i',S+'voz/'+f+'.mp3']
    fi.append(f'[{k}:a]aresample=44100,atrim={a:.3f}:{b:.3f},asetpts=PTS-STARTPTS,atempo={tp},volume={g:.1f}dB,alimiter=limit=0.8:level=0,afade=t=in:d=0.01,afade=t=out:st={max(0,d-.05):.3f}:d=0.05,asetpts=N/SR/TB,adelay={int(t0*1000)}:all=1[s{k}]')
    out+=[{'p':p,'t':round(t0+(x-a)/tp,3),'fin':round(t0+(y-a)/tp,3),'q':q} for p,x,y in w]; print(q,round(t,2),round(t0+d,2),round(g,1),' '.join(p for p,_,_ in w))
fi.append(''.join(f'[s{k}]' for k in range(len(P)))+f'amix=inputs={len(P)}:normalize=0,alimiter=limit=0.89:level=0,apad=whole_dur={FIN}[o]')
subprocess.run(['ffmpeg','-y','-v','error',*ins,'-filter_complex',';'.join(fi),'-map','[o]','-ac','1','-t',str(FIN),S+'voz.wav'],check=True); subprocess.run(['ffmpeg','-y','-v','error','-i',S+'voz.wav','-b:a','192k',V+'.mp3'],check=True)
json.dump(out,open(V+'.json','w'),ensure_ascii=False,indent=1); open(V+'.txt','w').write(' '.join(x['p'] for x in out))
