# Uploads both Photosynthesis Lab trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/a-level-pathway/igcse-biology/module-practicals/sim-photosynthesis-lab"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Photosynthesis Lab - Discovery Lab" --desc-file tools/trailer/meta/photosynthesis-en.txt --lang en --tags "Discovery Lab,IGCSE Biology,Edexcel,core practical,Paper 2,photosynthesis,starch test,pondweed,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Laboratorio de fotosíntesis - Discovery Lab" --desc-file tools/trailer/meta/photosynthesis-es.txt --lang es --tags "Discovery Lab,Biología IGCSE,Edexcel,práctica obligatoria,Paper 2,fotosíntesis,prueba del almidón,alga,MoreHuman Ed"
