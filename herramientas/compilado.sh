#!/bin/bash
# Arma los videos del sitio (mudos, en bucle) y el primer cuadro de cada uno.
# Uso: bash compilado.sh carpeta-de-originales carpeta-public
set -e
O=$1; V=$2/video; I=$2/img; mkdir -p "$V" "$I"
CODIFICA="-an -c:v libx264 -preset slow -profile:v high -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart -g 50"
cuadro() { # video, desde, filtro, ancho, salida
  ffmpeg -v error -ss "$2" -i "$1" -frames:v 1 -vf "$3,scale=$4:-2:in_color_matrix=bt709:out_range=pc,format=rgb24" -f image2pipe -c:v png - |
    python3 -c "import sys,io;from PIL import Image;Image.open(io.BytesIO(sys.stdin.buffer.read())).save(sys.argv[1],quality=80,method=6)" "$5.webp"
}

# La sonrisa va y vuelve, así el bucle no salta. Si cambia, medir de nuevo FOTO en escena/escena.ts.
BOCA="colorbalance=rm=-.015:bm=.045:rh=-.015:bh=.045,eq=brightness=.02:saturation=.94"
ffmpeg -v error -y -ss 8.6 -i "$O/3761533.mp4" -filter_complex "$BOCA,scale=2560:-2:flags=lanczos,fps=25,setsar=1,split[a][b];[b]reverse[r];[a][r]concat" $CODIFICA -crf 27 "$V/sonrisa.mp4" </dev/null &
cuadro "$O/3761533.mp4" 8.6 "$BOCA" 3200 "$I/sonrisa" </dev/null &

# La consulta: nombre, original, desde (s), dura (s)
while read -r nombre id desde dura; do
  ffmpeg -v error -y -ss "$desde" -t "$dura" -i "$O/$id.mp4" -vf "scale=1600:-2:flags=lanczos,fps=25" $CODIFICA -crf 27 "$V/$nombre.mp4" </dev/null &
  cuadro "$O/$id.mp4" "$desde" null 1600 "$I/$nombre" </dev/null &
done <<FIN
miramos 4490544 2.6 4
probamos 5889028 0.9 4
decidis 4488805 2.4 4
equipo 4490552 0.6 4
FIN
wait
