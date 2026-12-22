# Uploads both Energy in Food Lab trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/a-level-pathway/igcse-biology/module-practicals/sim-energy-in-food-lab"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Energy in Food Lab - Discovery Lab" --desc-file tools/trailer/meta/energy-food-en.txt --lang en --tags "Discovery Lab,IGCSE Biology,Edexcel,core practical,Paper 2,energy in food,calorimeter,burning food,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Laboratorio de energía en los alimentos - Discovery Lab" --desc-file tools/trailer/meta/energy-food-es.txt --lang es --tags "Discovery Lab,Biología IGCSE,Edexcel,práctica obligatoria,Paper 2,energía en los alimentos,calorímetro,MoreHuman Ed"
