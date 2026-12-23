# Uploads both Quadrat Sampling Lab trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/a-level-pathway/igcse-biology/module-practicals/sim-quadrat-sampling-lab"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Quadrat Sampling Lab - Discovery Lab" --desc-file tools/trailer/meta/quadrat-en.txt --lang en --tags "Discovery Lab,IGCSE Biology,Edexcel,core practical,Paper 2,quadrat,sampling,population,ecology,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Laboratorio de muestreo con cuadrantes - Discovery Lab" --desc-file tools/trailer/meta/quadrat-es.txt --lang es --tags "Discovery Lab,Biología IGCSE,Edexcel,práctica obligatoria,Paper 2,cuadrante,muestreo,población,ecología,MoreHuman Ed"
