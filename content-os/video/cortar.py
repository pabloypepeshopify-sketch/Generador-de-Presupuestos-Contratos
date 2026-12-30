"""Acorta los silencios de una voz y la acelera, recalculando los tiempos de cada palabra.
Uso: python3 cortar.py crudo.mp3 voces/<id>.mp3 scribe.json [vel=1.15] [umbral=-35dB] [hueco=0.12] [margen=0.06]
scribe.json: [[palabra, inicio, fin], ...] (sin etiquetas de emoción). Escribe voces/<id>.json con [{p,t,fin}]."""
import json
import re
import subprocess
import sys
from pathlib import Path

src, dst, scribe = sys.argv[1], Path(sys.argv[2]), sys.argv[3]
vel = float(sys.argv[4]) if len(sys.argv) > 4 else 1.15
umbral = sys.argv[5] if len(sys.argv) > 5 else '-35dB'
hueco = float(sys.argv[6]) if len(sys.argv) > 6 else 0.12
margen = float(sys.argv[7]) if len(sys.argv) > 7 else 0.06

pal = json.load(open(scribe))
dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src],
                           capture_output=True, text=True).stdout)
log = subprocess.run(['ffmpeg', '-v', 'info', '-i', src, '-af', f'silencedetect=noise={umbral}:d=0.05', '-f', 'null', '-'],
                     capture_output=True, text=True).stderr
ini = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', log)]
fin = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', log)]
sil = list(zip(ini, fin + [dur] * (len(ini) - len(fin))))

# tramos que se quitan: de cada silencio se queda «hueco» (repartido), al principio/final solo «margen»
quitar = []
p0, p1 = pal[0][1], pal[-1][2]
for s, e in sil:
    if e <= p0 + 0.01:      # silencio inicial
        if e - margen > 0: quitar.append((0, max(0, e - margen)))
        continue
    if s >= p1 - 0.01:      # silencio final
        quitar.append((min(dur, s + margen), dur)); continue
    if e - s > hueco:
        quitar.append((s + hueco / 2, e - hueco / 2))
quitar = [(a, b) for a, b in quitar if b - a > 0.005]

mantener, t = [], 0.0
for a, b in quitar:
    if a > t: mantener.append((t, a))
    t = b
if t < dur: mantener.append((t, dur))

def nuevo(x):
    q = sum(min(b, x) - a for a, b in quitar if a < x)
    return round((x - q) / vel, 3)

filt = ''.join(f'[0:a]atrim={a:.4f}:{b:.4f},asetpts=PTS-STARTPTS[s{i}];' for i, (a, b) in enumerate(mantener))
filt += ''.join(f'[s{i}]' for i in range(len(mantener))) + f'concat=n={len(mantener)}:v=0:a=1,atempo={vel}[o]'
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-filter_complex', filt, '-map', '[o]', '-b:a', '192k', str(dst)], check=True)
out = [{'p': w, 't': nuevo(a), 'fin': nuevo(b)} for w, a, b in pal]
dst.with_suffix('.json').write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding='utf-8')
d2 = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(dst)],
                          capture_output=True, text=True).stdout)
print(f'{dur:.2f}s → {d2:.2f}s; última palabra termina en {out[-1]["fin"]}s; {len(quitar)} cortes')
