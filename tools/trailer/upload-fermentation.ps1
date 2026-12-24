# Uploads both Fermentation Lab trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/a-level-pathway/igcse-biology/module-practicals/sim-fermentation-lab"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Fermentation Lab - Discovery Lab" --desc-file tools/trailer/meta/fermentation-en.txt --lang en --tags "Discovery Lab,IGCSE Biology,Edexcel,core practical,Paper 2,fermentation,yeast,anaerobic respiration,food production,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Laboratorio de fermentación - Discovery Lab" --desc-file tools/trailer/meta/fermentation-es.txt --lang es --tags "Discovery Lab,Biología IGCSE,Edexcel,práctica obligatoria,Paper 2,fermentación,levadura,respiración anaeróbica,producción de alimentos,MoreHuman Ed"
