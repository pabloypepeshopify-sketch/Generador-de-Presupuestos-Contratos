"""Pista de voz de «Resaca en 5 países»: recorta cada frase, la iguala de volumen y las encadena con pausas mínimas."""
import subprocess, json, re, os
S=os.environ.get('FIN','/tmp/claude-0/s/395794575478/scratchpad/res/'); V='/home/user/Generador-de-Presupuestos-Contratos/content-os/video/voces/resaca_paises'
# toma, desde, hasta, tempo, pausa después, quién (r = narrador, m = los resacosos, y = la abuela, c = la camarera), dB, [(palabra, ini, fin)]
P=[('n',.03,2.27,1.2,.1,'r',1,[('¿Qué',.05,.15),('piden',.16,.4),('con',.48,.56),('resaca…',.64,1.28),('en',1.44,1.6),('cada',1.65,1.76),('país?',1.84,2.24)]),
('n',2.6,3.34,1.16,.03,'r',0,[('México:',2.62,3.3)]),('n',3.34,4.28,1.12,.03,'r',0,[('chilaquiles…',3.36,4.2)]),
('n',4.33,5.74,1.17,.02,'r',0,[('¡que',4.35,4.42),('pican',4.48,4.8),('más',4.88,5.04),('que',5.12,5.2),('la',5.24,5.28),('cruda!',5.36,5.72)]),
('r',5.44,6.78,1.6,.06,'m',-1,[('¡Pica,',5.44,5.78),('pica,',5.84,6.13),('pica!',6.16,6.7)]),
('n',6.16,6.62,1.0,.12,'r',-3,[('Japón:',6.18,6.6)]),('n',7.1,8.7,1.14,.08,'r',-3,[('sopa',7.2,7.44),('de',7.48,7.52),('miso',7.6,7.84),('con',7.92,8.0),('almejas…',8.08,8.68)]),
('n',8.95,10.06,1.1,.78,'r',-3,[('y',8.96,9.0),('en',9.04,9.12),('silencio.',9.2,10.0)]),
('n',10.08,10.72,1.1,.04,'r',0,[('Colombia:',10.1,10.68)]),('n',10.9,11.96,1.15,.06,'r',0,[('¡caldo',10.93,11.2),('de',11.28,11.32),('costilla!',11.36,11.92)]),
('y',1.9,3.48,1.15,.3,'y',1,[('¡Tómeselo',1.92,2.5),('todo,',2.64,3.0),('mijo!',3.04,3.44)]),
('n',12.12,13.02,1.18,.02,'r',0,[('Inglaterra:',12.16,13.0)]),('n',13.02,14.94,1.2,.02,'r',0,[('huevos,',13.04,13.56),('beicon,',13.6,14.04),('salchichas…',14.08,14.88)]),
('n',14.94,15.66,1.0,.12,'r',1,[('¡y',14.95,15.0),('alubias!',15.04,15.62)]),('r',9.32,10.2,1.25,.0,'m',-4,[('Zzzz…',9.34,10.14)]),
('n',15.94,16.54,1.1,.05,'r',0,[('¿Y',15.96,16.06),('España?',16.08,16.5)]),('n',16.65,17.37,1.12,.03,'r',-1,[('Ni',16.66,16.95),('hables…',17.0,17.34)]),
('n',17.46,18.52,1.16,.03,'r',0,[('tocas',17.48,17.84),('la',17.92,18.0),('tarjeta,',18.08,18.5)]),('n',18.6,19.38,1.06,.08,'r',1,[('¡y',18.62,18.88),('churros!',18.92,19.34)]),
('n',19.6,20.28,1.15,.03,'r',0,[('Aunque',19.62,19.92),('aquí…',20.0,20.25)]),('n',20.5,21.62,1.12,.1,'r',1,[('¡nadie',20.53,20.88),('se',20.92,20.96),('ha',21.0,21.04),('acostado!',21.08,21.57)]),
('c',.06,1.29,1.2,.0,'c',2,[('¡¿ALGO',.09,.5),('MÁS?!',.57,1.25)])]
def rms(f,a,b):
    e=subprocess.run(['ffmpeg','-ss',str(a),'-t',str(b-a),'-i',S+'voz/'+f+'.mp3','-af','silenceremove=stop_periods=-1:stop_duration=0.08:stop_threshold=-45dB,volumedetect','-f','null','-'],capture_output=True,text=True).stderr; return float(re.search(r'mean_volume: (\S+)',e)[1])
fi,ins,out=[],[],[]; t=.36   # antes de la voz cae la bandeja: ¡CLANG!
for k,(f,a,b,tp,pausa,q,vol,w) in enumerate(P):
    g=min(18,-17-rms(f,a,b))+vol; d=(b-a)/tp; ins+=['-i',S+'voz/'+f+'.mp3']
    fi.append(f'[{k}:a]aresample=44100,atrim={a:.3f}:{b:.3f},asetpts=PTS-STARTPTS,atempo={tp},volume={g:.1f}dB,alimiter=limit=0.8:level=0,afade=t=in:d=0.01,afade=t=out:st={max(0,d-.05):.3f}:d=0.05,asetpts=N/SR/TB,adelay={int(t*1000)}:all=1[s{k}]')
    out+=[{'p':p,'t':round(t+max(0,x-a)/tp,3),'fin':round(t+min(b-a,y-a)/tp,3),'q':q} for p,x,y in w]; print(q,round(t,2),round(t+d,2),round(g,1),' '.join(p for p,_,_ in w)); t+=d+pausa
FIN=round(t+.12,2); print('FIN',FIN)
fi.append(''.join(f'[s{k}]' for k in range(len(P)))+f'amix=inputs={len(P)}:normalize=0,alimiter=limit=0.89:level=0,apad=whole_dur={FIN}[o]')
subprocess.run(['ffmpeg','-y','-v','error',*ins,'-filter_complex',';'.join(fi),'-map','[o]','-ac','1','-t',str(FIN),S+'voz.wav'],check=True); subprocess.run(['ffmpeg','-y','-v','error','-i',S+'voz.wav','-b:a','192k',V+'.mp3'],check=True)
json.dump(out,open(V+'.json','w'),ensure_ascii=False,indent=1); open(V+'.txt','w').write(' '.join(x['p'] for x in out))
