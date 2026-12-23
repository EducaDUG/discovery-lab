# Uploads both Breath Rate Lab trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/a-level-pathway/igcse-biology/module-practicals/sim-breath-rate-lab"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Breath Rate Lab - Discovery Lab" --desc-file tools/trailer/meta/breath-rate-en.txt --lang en --tags "Discovery Lab,IGCSE Biology,Edexcel,core practical,Paper 1,breathing rate,exercise,limewater,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Laboratorio de ritmo respiratorio - Discovery Lab" --desc-file tools/trailer/meta/breath-rate-es.txt --lang es --tags "Discovery Lab,Biología IGCSE,Edexcel,práctica obligatoria,Paper 1,ritmo respiratorio,ejercicio,agua de cal,MoreHuman Ed"
