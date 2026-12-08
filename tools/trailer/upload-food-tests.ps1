# Uploads both Food Tests Lab trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/a-level-pathway/igcse-biology/module-practicals/sim-food-tests-lab"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Food Tests Lab - Discovery Lab" --desc-file tools/trailer/meta/food-tests-en.txt --lang en --tags "Discovery Lab,IGCSE Biology,Edexcel,core practical,food tests,Benedict's test,Biuret test,iodine test,emulsion test,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Laboratorio de pruebas de alimentos - Discovery Lab" --desc-file tools/trailer/meta/food-tests-es.txt --lang es --tags "Discovery Lab,Biología IGCSE,Edexcel,práctica obligatoria,pruebas de alimentos,prueba de Benedict,prueba de Biuret,prueba del yodo,MoreHuman Ed"
