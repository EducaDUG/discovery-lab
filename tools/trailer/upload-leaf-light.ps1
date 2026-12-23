# Uploads both Leaf Light Lab trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/a-level-pathway/igcse-biology/module-practicals/sim-leaf-light-lab"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Leaf Light Lab - Discovery Lab" --desc-file tools/trailer/meta/leaf-light-en.txt --lang en --tags "Discovery Lab,IGCSE Biology,Edexcel,core practical,Paper 2,photosynthesis,gas exchange,indicator tube,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Laboratorio de luz y hoja - Discovery Lab" --desc-file tools/trailer/meta/leaf-light-es.txt --lang es --tags "Discovery Lab,Biología IGCSE,Edexcel,práctica obligatoria,Paper 2,fotosíntesis,intercambio de gases,tubo con indicador,MoreHuman Ed"
