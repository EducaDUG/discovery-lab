# Uploads both Sprout Lab trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "primary/leap-science/module-30-plant-needs/sim-sprout-lab"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Sprout Lab: Plant Needs - Discovery Lab" --desc-file tools/trailer/meta/sprout-lab-en.txt --lang en --tags "Discovery Lab,plants,fair test,soil,primary science,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Laboratorio de brotes: necesidades de las plantas - Discovery Lab" --desc-file tools/trailer/meta/sprout-lab-es.txt --lang es --tags "Discovery Lab,plantas,prueba justa,tierra,ciencias primaria,MoreHuman Ed"
