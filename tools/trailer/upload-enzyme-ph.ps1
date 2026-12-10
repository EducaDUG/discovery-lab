# Uploads both Catalase pH Lab trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/a-level-pathway/igcse-biology/module-practicals/sim-enzyme-ph-lab"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Catalase pH Lab - Discovery Lab" --desc-file tools/trailer/meta/enzyme-ph-en.txt --lang en --tags "Discovery Lab,IGCSE Biology,Edexcel,core practical,Paper 2,enzymes,catalase,pH,hydrogen peroxide,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Laboratorio de pH y catalasa - Discovery Lab" --desc-file tools/trailer/meta/enzyme-ph-es.txt --lang es --tags "Discovery Lab,Biología IGCSE,Edexcel,práctica obligatoria,Paper 2,enzimas,catalasa,pH,peróxido de hidrógeno,MoreHuman Ed"
