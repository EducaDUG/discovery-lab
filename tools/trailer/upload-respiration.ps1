# Uploads both Respiration Lab trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/a-level-pathway/igcse-biology/module-practicals/sim-respiration-lab"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Respiration Lab - Discovery Lab" --desc-file tools/trailer/meta/respiration-en.txt --lang en --tags "Discovery Lab,IGCSE Biology,Edexcel,core practical,Paper 1,respiration,indicator tube,vacuum flask,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Laboratorio de respiración - Discovery Lab" --desc-file tools/trailer/meta/respiration-es.txt --lang es --tags "Discovery Lab,Biología IGCSE,Edexcel,práctica obligatoria,Paper 1,respiración,tubo con indicador,frasco de vacío,MoreHuman Ed"
