#!/bin/bash
# out/*.png -> public/film/*.webp. In-between frames are doubled by motion interpolation.
# usage: encode.sh <render dir> <public/film dir>
set -e; O=$1; W=$2; T=$(mktemp -d)
one(){ a=$1; d=$T/$a; mkdir -p $d/i $d/o
  ffmpeg -v error -y -i $O/h$a.png -vf scale=1120:630 $d/i/00.png; ffmpeg -v error -y -i $O/h$((a+1)).png -vf scale=1120:630 $d/i/15.png
  for k in 01 02 03 04 05 06 07 08 09 10 11 12 13 14; do cp $O/t$a-$k.png $d/i/$k.png; done
  # one padding frame at each end, which the interpolator needs
  cp $d/i/15.png $d/i/16.png
  ffmpeg -v error -y -framerate 15 -i $d/i/%02d.png -vf "minterpolate=fps=30:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1:scd=none" -start_number 0 $d/o/%02d.png
  for k in $(seq 1 29); do n=$(printf %02d $k); ffmpeg -v error -y -i $d/o/$n.png -c:v libwebp -quality 72 -compression_level 6 $W/t$a-$n.webp; done; }
for a in 0 1 2 3 4 5; do one $a & [ $((a%3)) = 2 ] && wait; done
for a in 0 1 2 3 4 5 6; do ffmpeg -v error -y -i $O/h$a.png -c:v libwebp -quality 82 -compression_level 6 $W/h$a.webp; done
rm -r $T
