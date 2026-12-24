# Uploads both Transect Distribution Lab trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/a-level-pathway/igcse-biology/module-practicals/sim-transect-distribution-lab"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Transect Distribution Lab - Discovery Lab" --desc-file tools/trailer/meta/transect-en.txt --lang en --tags "Discovery Lab,IGCSE Biology,Edexcel,core practical,Paper 2,transect,quadrat,distribution,ecology,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Laboratorio de transectos - Discovery Lab" --desc-file tools/trailer/meta/transect-es.txt --lang es --tags "Discovery Lab,Biología IGCSE,Edexcel,práctica obligatoria,Paper 2,transecto,cuadrante,distribución,ecología,MoreHuman Ed"
