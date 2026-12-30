"""Pista de voz de «Fin de año en cada país»: recorta cada frase, la iguala de volumen y las encadena con pausas mínimas."""
import subprocess, json, re, os
S=os.environ.get('FIN','/tmp/claude-0/s/395794575478/scratchpad/fin/'); V='/home/user/Generador-de-Presupuestos-Contratos/content-os/video/voces/fin_de_ano_paises'
T={k:json.load(open(S+'voz/'+k+'.json')) for k in ('t2','m1','m2')}
# toma, desde, hasta, tempo, pausa después, quién (r = narrador, m = mochilero), dB, palabras (de la toma) o [(texto, ini, fin)]
P=[('t2',0,2.33,1.16,.05,'r',0,(0,9)),('t2',2.55,3.22,1.1,.05,'r',0,(9,10)),('t2',3.40,4.66,1.13,.04,'r',0,(10,15)),('t2',4.70,5.66,1.05,.32,'r',1,(15,17)),
('t2',5.85,6.42,1.1,.04,'r',0,(17,18)),('t2',6.55,7.78,1.15,.02,'r',0,(18,22)),('t2',7.785,9.12,1.17,.0,'r',0,(22,27)),('m1',4.15,5.2,1.6,.08,'m',-1,[('¡Uy,',4.15,4.45),('uy,',4.45,4.75),('uy!',4.75,5.2)]),
('t2',9.30,9.92,1.1,.05,'r',0,(27,28)),('t2',10.12,11.14,1.08,.05,'r',0,(28,31)),('t2',11.31,12.75,1.14,.02,'r',0,(31,37)),('m1',2.12,3.0,1.1,.1,'m',-2,[('¡¡AAAAH!!',2.12,3.0)]),
('t2',13.10,13.74,1.08,.06,'r',0,(37,38)),('t2',14.04,15.66,1.15,.06,'r',0,(38,41)),('t2',15.78,16.4,1.0,.24,'r',-1,(41,43)),
('t2',16.88,17.62,1.08,.05,'r',0,(43,45)),('t2',17.74,18.74,1.08,.04,'r',0,(45,48)),('t2',18.79,19.45,1.05,.06,'r',1,(48,50)),('t2',19.5,20.17,1.05,.4,'r',0,(50,51)),('t2',20.2,21.15,1.05,.08,'r',1,(51,55)),
('m2',5.98,7.25,1.18,.0,'m',1,[('¿Y',5.98,6.2),('em',6.2,6.45),('ef',6.45,6.7),('fuyo?',6.7,7.2)])]
def rms(f,a,b):
    e=subprocess.run(['ffmpeg','-ss',str(a),'-t',str(b-a),'-i',S+'voz/'+f+'.mp3','-af','silenceremove=stop_periods=-1:stop_duration=0.08:stop_threshold=-45dB,volumedetect','-f','null','-'],capture_output=True,text=True).stderr; return float(re.search(r'mean_volume: (\S+)',e)[1])
fi,ins,out=[],[],[]; t=.03
for k,(f,a,b,tp,pausa,q,vol,ws) in enumerate(P):
    w=ws if isinstance(ws,list) else T[f][ws[0]:ws[1]]; g=min(18,-17-rms(f,a,b))+vol; d=(b-a)/tp; ins+=['-i',S+'voz/'+f+'.mp3']
    fi.append(f'[{k}:a]aresample=44100,atrim={a:.3f}:{b:.3f},asetpts=PTS-STARTPTS,atempo={tp},volume={g:.1f}dB,alimiter=limit=0.8:level=0,afade=t=in:d=0.01,afade=t=out:st={max(0,d-.05):.3f}:d=0.05,asetpts=N/SR/TB,adelay={int(t*1000)}:all=1[s{k}]')
    out+=[{'p':p,'t':round(t+max(0,x-a)/tp,3),'fin':round(t+min(b-a,y-a)/tp,3),'q':q} for p,x,y in w]; print(q,round(t,2),round(t+d,2),round(g,1),' '.join(p for p,_,_ in w)); t+=d+pausa
FIN=round(t+.3,2); print('FIN',FIN)
fi.append(''.join(f'[s{k}]' for k in range(len(P)))+f'amix=inputs={len(P)}:normalize=0,alimiter=limit=0.89:level=0,apad=whole_dur={FIN}[o]')
subprocess.run(['ffmpeg','-y','-v','error',*ins,'-filter_complex',';'.join(fi),'-map','[o]','-ac','1','-t',str(FIN),S+'voz.wav'],check=True); subprocess.run(['ffmpeg','-y','-v','error','-i',S+'voz.wav','-b:a','192k',V+'.mp3'],check=True)
json.dump(out,open(V+'.json','w'),ensure_ascii=False,indent=1); open(V+'.txt','w').write(' '.join(x['p'] for x in out))
