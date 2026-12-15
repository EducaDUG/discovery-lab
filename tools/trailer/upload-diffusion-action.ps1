# Uploads both Diffusion in Action trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/a-level-pathway/pre-ig/science/pre-ig-stage-1/biology/module-3-moving-substances/sim-diffusion-in-action"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Diffusion in Action - Particles, Gradients and Cells - Discovery Lab" --desc-file tools/trailer/meta/diffusion-action-en.txt --lang en --tags "Discovery Lab,Year 9 science,Grade 8 science,diffusion,particles,concentration gradient,cells,biology,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Difusión en acción - Partículas, gradientes y células - Discovery Lab" --desc-file tools/trailer/meta/diffusion-action-es.txt --lang es --tags "Discovery Lab,ciencias Año 9,Grado 8,difusión,partículas,gradiente de concentración,células,biología,MoreHuman Ed"
