# Uploads both Perfume Classroom trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/a-level-pathway/pre-ig/science/pre-ig-stage-1/biology/module-3-moving-substances/sim-perfume-classroom"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "The Perfume Classroom - Diffusion and Cells - Discovery Lab" --desc-file tools/trailer/meta/perfume-classroom-en.txt --lang en --tags "Discovery Lab,Year 9 science,Grade 8 science,diffusion,particles,partially permeable membrane,cells,biology,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "El aula del perfume - Difusión y células - Discovery Lab" --desc-file tools/trailer/meta/perfume-classroom-es.txt --lang es --tags "Discovery Lab,ciencias Año 9,Grado 8,difusión,partículas,membrana parcialmente permeable,células,biología,MoreHuman Ed"
