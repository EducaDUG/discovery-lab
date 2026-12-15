# Uploads both Cell Kingdoms trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/a-level-pathway/pre-ig/science/pre-ig-stage-1/biology/module-2-cells-and-microscopy/sim-prokaryotes-eukaryotes-lab"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Cell Kingdoms: Prokaryotes vs Eukaryotes - Discovery Lab" --desc-file tools/trailer/meta/prokaryotes-en.txt --lang en --tags "Discovery Lab,Year 9 biology,Grade 8 biology,prokaryotes,eukaryotes,bacteria,cell structure,microscope,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Reinos celulares: procariotas y eucariotas - Discovery Lab" --desc-file tools/trailer/meta/prokaryotes-es.txt --lang es --tags "Discovery Lab,biología Year 9,Grado 8,procariotas,eucariotas,bacterias,estructura celular,microscopio,MoreHuman Ed"
