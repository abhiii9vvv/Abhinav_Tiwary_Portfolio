#!/bin/bash
# Rendered PNGs to WebP. usage: encode.sh <render dir> <public/film dir>
set -e; export W=$2; mkdir -p "$W"
ls "$1"/[ht]*.png | grep -v '\.tmp\.png' | xargs -P 4 -I{} sh -c 'n=$(basename {} .png); case $n in h*) q=82;; *) q=74;; esac; ffmpeg -v error -y -i {} -c:v libwebp -quality $q -compression_level 6 "$W/$n.webp"'
