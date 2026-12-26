#!/bin/bash
# Arma el video de la portada (mudo, en bucle) y su primer cuadro.
# Uso: bash compilado.sh carpeta-de-originales salida
# Cada toma: archivo, desde (s), dura (s), x del recorte de 2592x2160, ritmo, color
set -e
O=$1; S=$2; mkdir -p "$S"
BOCA="colorbalance=rm=-.015:bm=.045:rh=-.015:bh=.045,eq=brightness=.02:saturation=.94"
TOMAS=("3761533 8.6 2.4 664 1 $BOCA" "4490544 2.6 2.2 1100 1 null" "4488805 2.4 2.6 500 1 null" "4490552 0.6 2.2 560 1 null" "5889028 0.9 2.2 1000 1.19880 null" "3762907 1.0 2.4 640 1 null")
E=(); F=""; n=0; J=""
for t in "${TOMAS[@]}"; do read -r id de du x r c <<<"$t"
  E+=(-ss $de -t $du -i "$O/$id.mp4")
  F+="[$n:v]crop=2592:2160:$x:0,$c,setpts=(PTS-STARTPTS)*$r,fps=25,format=yuv420p,setsar=1[v$n];"; J+="[v$n]"; n=$((n+1)); done
F+="${J}concat=n=$n:v=1,split[a][b];[a]scale=1944:1620:flags=lanczos[g];[b]scale=1296:1080:flags=lanczos[c]"
C="-an -c:v libx264 -preset slow -profile:v high -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart -g 50"
ffmpeg -v error -y "${E[@]}" -filter_complex "$F" -map "[g]" $C -crf 25 "$S/portada.mp4" -map "[c]" $C -crf 26 "$S/portada-celular.mp4"
ffmpeg -v error -y -ss 8.6 -i "$O/3761533.mp4" -frames:v 1 -vf "crop=2592:2160:664:0,$BOCA,scale=in_color_matrix=bt709:out_range=pc,format=rgb24" "$S/sonrisa.png"
python3 -c "import sys;from PIL import Image;Image.open(sys.argv[1]+'/sonrisa.png').save(sys.argv[1]+'/sonrisa.webp',quality=84,method=6)" "$S"
