#!/usr/bin/env bash
# Tomas verticales nítidas para «¿Y si cada paso contara?» v2 (1188x2112, un poco más grandes que el cuadro para el
# movimiento de cámara). Fuentes: Mixkit en 4K (licencia libre) en $MX y la toma de la plaza de Tarija de la web.
set -euo pipefail
MX=${MX:-/tmp/w/mx}
O=public/ysi2/v
cut(){ # nombre fuente inicio dur cx zoom cy
  local z=${6:-1} cy=${7:-0.5}
  ffmpeg -v error -y -ss $3 -t $4 -i "$2" -an -vf "scale=w='max(1188/iw,2112/ih)*$z*iw':h=-2:flags=lanczos,crop=1188:2112:'min(max(iw*$5-594,0),iw-1188)':'min(max(ih*$cy-1056,0),ih-2112)',unsharp=5:5:0.4:5:5:0,fps=30,format=yuv420p" -c:v libx264 -preset slow -crf 13 -movflags +faststart $O/$1.mp4
}
cut pies-vereda   $MX/4893.mp4  0.4 1.2 0.5
cut pies-cerca    $MX/4893.mp4  3.0 1.2 0.5 1.55 0.78
cut pies-parque   $MX/32616.mp4 2.0 1.2 0.42
cut pies-hojas    $MX/32622.mp4 1.0 1.2 0.5
cut pies-cebra    $MX/98.mp4    1.2 1.2 0.42
P=../apps/partner/public/web/vid/tarija-plaza.mp4
cut plaza-fuente  $P 6.6 1.2 0.5
cut plaza-gente   $P 2.6 1.2 0.55
