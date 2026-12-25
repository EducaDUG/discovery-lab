# Uploads both Critter Island trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "primary/leap-science/module-15-how-animals-adapt/sim-critter-island"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Critter Island - Discovery Lab" --desc-file tools/trailer/meta/critter-island-en.txt --lang en --tags "Discovery Lab,science simulation,primary science,animal adaptations,extinct animals,endangered animals,science for kids,STEM,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "La isla de los bichos - Discovery Lab" --desc-file tools/trailer/meta/critter-island-es.txt --lang es --tags "Discovery Lab,simulación de ciencias,ciencias primaria,adaptación animal,animales extintos,animales en peligro,ciencia para niños,STEM,MoreHuman Ed"
