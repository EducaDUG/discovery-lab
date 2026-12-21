# Uploads both Publishing House trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "primary/computer-skills/primary-2-computer-skills/term-2/chapter-9-word-processing/sim-publishing-house"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Publishing House: Build and Publish - Discovery Lab" --desc-file tools/trailer/meta/publishing-house-en.txt --lang en --tags "Discovery Lab,Year 6 computing,Grade 5 computing,word processing,images and tables,version history,export PDF,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Editorial: crear y publicar - Discovery Lab" --desc-file tools/trailer/meta/publishing-house-es.txt --lang es --tags "Discovery Lab,informática Año 6,Grado 5,procesador de textos,imágenes y tablas,historial de versiones,exportar PDF,MoreHuman Ed"
