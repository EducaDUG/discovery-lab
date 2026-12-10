# Uploads both Amylase Temperature Lab trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/a-level-pathway/igcse-biology/module-practicals/sim-enzyme-temperature-lab"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Amylase Temperature Lab - Discovery Lab" --desc-file tools/trailer/meta/enzyme-temp-en.txt --lang en --tags "Discovery Lab,IGCSE Biology,Edexcel,core practical,enzymes,amylase,temperature,rate of reaction,starch,iodine test,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Laboratorio de temperatura y amilasa - Discovery Lab" --desc-file tools/trailer/meta/enzyme-temp-es.txt --lang es --tags "Discovery Lab,Biología IGCSE,Edexcel,práctica obligatoria,enzimas,amilasa,temperatura,velocidad de reacción,almidón,MoreHuman Ed"
