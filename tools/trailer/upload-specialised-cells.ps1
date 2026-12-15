# Uploads both Cell Specialists trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/a-level-pathway/pre-ig/science/pre-ig-stage-1/biology/module-2-cells-and-microscopy/sim-specialised-cells-lab"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Cell Specialists: Cells in Action - Specialised Cells - Discovery Lab" --desc-file tools/trailer/meta/specialised-cells-en.txt --lang en --tags "Discovery Lab,Year 9 biology,Grade 8 biology,specialised cells,cell structure,microscope,red blood cell,root hair cell,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Células especialistas: células en acción - Células especializadas - Discovery Lab" --desc-file tools/trailer/meta/specialised-cells-es.txt --lang es --tags "Discovery Lab,biología Year 9,Grado 8,células especializadas,estructura celular,microscopio,glóbulo rojo,pelo radicular,MoreHuman Ed"
