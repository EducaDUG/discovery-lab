# Uploads both Flower Power trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/a-level-pathway/pre-ig/science/pre-ig-stage-1/biology/module-4-reproduction/sim-flowering-plants-lab"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Flower Power: From Pollen to Seed - Plant Reproduction - Discovery Lab" --desc-file tools/trailer/meta/flowering-en.txt --lang en --tags "Discovery Lab,Year 9 biology,Grade 8 biology,plant reproduction,pollination,fertilisation,parts of a flower,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "El poder de las flores: del polen a la semilla - Reproducción de las plantas - Discovery Lab" --desc-file tools/trailer/meta/flowering-es.txt --lang es --tags "Discovery Lab,biología Year 9,Grado 8,reproducción de las plantas,polinización,fecundación,partes de la flor,MoreHuman Ed"
