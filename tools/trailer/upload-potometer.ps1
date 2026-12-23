# Uploads both Potometer Lab trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/a-level-pathway/igcse-biology/module-practicals/sim-potometer-lab"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Potometer Lab - Discovery Lab" --desc-file tools/trailer/meta/potometer-en.txt --lang en --tags "Discovery Lab,IGCSE Biology,Edexcel,core practical,Paper 2,potometer,transpiration,plants,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Laboratorio del potómetro - Discovery Lab" --desc-file tools/trailer/meta/potometer-es.txt --lang es --tags "Discovery Lab,Biología IGCSE,Edexcel,práctica obligatoria,Paper 2,potómetro,transpiración,plantas,MoreHuman Ed"
