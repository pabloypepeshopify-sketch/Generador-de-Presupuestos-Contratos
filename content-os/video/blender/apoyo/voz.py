import subprocess, json, re, os
S=os.environ.get('TOMAS','/tmp/claude-0/s/395794575478/scratchpad/bar/'); V='/home/user/Generador-de-Presupuestos-Contratos/content-os/video/voces/salva1'
T={k:json.load(open(S+k+'.json')) for k in ('a1','n','d','g','k')}
# toma, primera palabra, nº de palabras, tempo, segundo, quién, subtítulo, dB
P=[('a1',0,8,1.04,.05,'a',1,0),('a1',8,9,1.06,4.35,'a',1,0),('a1',17,9,1.06,7.45,'a',1,0),('a1',26,7,1.0,10.8,'a',1,1),
('d',0,6,1.0,14.75,'d',1,0),('a1',33,4,1.0,17.1,'a',1,0),('a1',37,5,1.0,20.3,'a',1,0),
('d',6,2,1.0,22.3,'d',1,0),('g',0,2,1.0,23.05,'g',1,0),('k',0,2,1.0,24.2,'k',1,0),
('a1',42,12,1.03,25.15,'a',1,0),('d',6,2,1.0,26.0,'d',0,-12),('k',0,2,1.0,26.9,'k',0,-13),('g',0,2,1.05,27.7,'g',0,-13),
('d',8,3,1.0,29.0,'d',1,0),('g',2,4,1.0,29.9,'g',1,0),('a1',54,4,.95,31.75,'a',1,0),
('n',0,3,1.0,33.7,'n',1,0),('a1',58,4,1.0,35.3,'a',1,0),('n',3,11,1.04,36.5,'n',1,0),
('d',11,3,1.0,40.75,'d',1,0),('a1',62,6,1.0,42.0,'a',1,0),('n',14,8,1.05,44.1,'n',1,0),('n',22,9,1.05,47.35,'n',1,0),
('g',6,6,1.02,50.45,'g',1,0),('k',2,10,1.0,53.35,'k',1,0),('a1',68,5,1.0,56.5,'a',1,0),('a1',73,13,1.0,59.1,'a',1,0),('a1',86,3,1.0,63.55,'a',1,0)]
FIN=64.5
def rms(f,a,b):
    e=subprocess.run(['ffmpeg','-ss',str(a),'-t',str(b-a),'-i',S+f+'.mp3','-af','silenceremove=stop_periods=-1:stop_duration=0.08:stop_threshold=-45dB,volumedetect','-f','null','-'],capture_output=True,text=True).stderr; return float(re.search(r'mean_volume: (\S+)',e)[1])
fi,ins,out=[],[],[]
for k,(f,i,n,tp,t,q,sub,vol) in enumerate(P):
    w=T[f][i:i+n]; a=max(0,w[0][1]-.03); b=w[-1][2]+.06; g=min(16,-17-rms(f,a,b))+vol; t0=max(0,t-.03/tp); d=(b-a)/tp; ins+=['-i',S+f+'.mp3']
    fi.append(f'[{k}:a]atrim={a:.3f}:{b:.3f},asetpts=PTS-STARTPTS,aresample=44100,atempo={tp},volume={g:.1f}dB,alimiter=limit=0.8:level=0,afade=t=in:d=0.01,afade=t=out:st={d-.05:.3f}:d=0.05,asetpts=N/SR/TB,adelay={int(t0*1000)}:all=1[s{k}]')
    if sub:
        out+=[{'p':p,'t':round(t0+(x-a)/tp,3),'fin':round(t0+(y-a)/tp,3),'q':q} for p,x,y in w]; print(q,round(t,2),round(t0+d,2),' '.join(p for p,_,_ in w))
fi.append(''.join(f'[s{k}]' for k in range(len(P)))+f'amix=inputs={len(P)}:normalize=0,alimiter=limit=0.89:level=0,apad=whole_dur={FIN}[o]')
subprocess.run(['ffmpeg','-y','-v','error',*ins,'-filter_complex',';'.join(fi),'-map','[o]','-ac','1','-t',str(FIN),S+'voz.wav'],check=True); subprocess.run(['ffmpeg','-y','-v','error','-i',S+'voz.wav','-b:a','192k',V+'.mp3'],check=True)
out.sort(key=lambda x:x['t']); json.dump(out,open(V+'.json','w'),ensure_ascii=False,indent=1); open(V+'.txt','w').write(' '.join(x['p'] for x in out))
