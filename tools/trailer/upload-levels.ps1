# Uploads both Zoom Chain trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/a-level-pathway/pre-ig/science/pre-ig-stage-1/biology/module-2-cells-and-microscopy/sim-levels-of-organisation-lab"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Zoom Chain: Levels of Organisation - Discovery Lab" --desc-file tools/trailer/meta/levels-en.txt --lang en --tags "Discovery Lab,Year 9 biology,Grade 8 biology,levels of organisation,cells tissues organs,organ systems,sunflower,human body,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Cadena de zoom: niveles de organización - Discovery Lab" --desc-file tools/trailer/meta/levels-es.txt --lang es --tags "Discovery Lab,biología Year 9,Grado 8,niveles de organización,células tejidos órganos,sistemas de órganos,girasol,cuerpo humano,MoreHuman Ed"
