# Uploads both Pollination trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/a-level-pathway/pre-ig/science/pre-ig-stage-1/biology/module-4-reproduction/sim-pollination-lab"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Pollination: Special Delivery - Self, Cross, Wind and Insect - Discovery Lab" --desc-file tools/trailer/meta/pollination-en.txt --lang en --tags "Discovery Lab,Year 9 science,Grade 8 science,pollination,flowers,cross-pollination,plants,biology,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Polinización: entrega especial - Viento e insectos - Discovery Lab" --desc-file tools/trailer/meta/pollination-es.txt --lang es --tags "Discovery Lab,ciencias Año 9,Grado 8,polinización,flores,polinización cruzada,plantas,biología,MoreHuman Ed"
