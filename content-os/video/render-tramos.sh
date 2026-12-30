#!/bin/bash
# Renderiza un vídeo largo en N procesos a la vez y une los trozos: ./render-tramos.sh <id> <fotogramas> [procesos]
cd "$(dirname "$0")"; id=$1; total=$2; n=${3:-4}; paso=$(( (total + n - 1) / n )); S=../salida/videos; rm -f $S/$id.tramo*.mp4; ps=()
for ((i=0;i<n;i++)); do node render.mjs $id --tramo $((i*paso)),$(((i+1)*paso)) > /tmp/$id.tramo$i.log 2>&1 & ps+=($!); done
for p in "${ps[@]}"; do wait $p || { echo "falló un tramo"; exit 1; }; done
for f in $(ls $S/$id.tramo*.mp4 | sort); do echo "file '$(basename $f)'"; done > $S/$id.lista.txt
ffmpeg -v error -y -f concat -safe 0 -i $S/$id.lista.txt -c copy $S/$id.mp4 && node render.mjs $id --sonido && rm -f $S/$id.tramo*.mp4 $S/$id.lista.txt
grep -h "CHOQUE\|cue no\|rror" /tmp/$id.tramo*.log | sort | uniq -c | head -40
