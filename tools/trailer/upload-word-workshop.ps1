# Uploads both Word Workshop trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "primary/computer-skills/primary-2-computer-skills/term-2/chapter-9-word-processing/sim-word-workshop"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Word Workshop: Write, Save and Share - Discovery Lab" --desc-file tools/trailer/meta/word-workshop-en.txt --lang en --tags "Discovery Lab,Year 6 computing,Grade 5 computing,word processing,cut copy paste,file types,online safety,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Taller de textos: escribir, guardar y compartir - Discovery Lab" --desc-file tools/trailer/meta/word-workshop-es.txt --lang es --tags "Discovery Lab,informática Año 6,Grado 5,procesador de textos,cortar copiar pegar,tipos de archivo,seguridad en línea,MoreHuman Ed"
