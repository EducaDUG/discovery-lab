# Uploads both Germination Conditions Lab trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/a-level-pathway/igcse-biology/module-practicals/sim-germination-conditions-lab"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Germination Conditions Lab - Discovery Lab" --desc-file tools/trailer/meta/germination-en.txt --lang en --tags "Discovery Lab,IGCSE Biology,Edexcel,core practical,Paper 2,germination,seeds,plants,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Laboratorio de condiciones de germinación - Discovery Lab" --desc-file tools/trailer/meta/germination-es.txt --lang es --tags "Discovery Lab,Biología IGCSE,Edexcel,práctica obligatoria,Paper 2,germinación,semillas,plantas,MoreHuman Ed"
