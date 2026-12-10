# Uploads both Diffusion and Osmosis Lab trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/a-level-pathway/igcse-biology/module-practicals/sim-diffusion-osmosis-lab"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Diffusion and Osmosis Lab - Discovery Lab" --desc-file tools/trailer/meta/diffusion-en.txt --lang en --tags "Discovery Lab,IGCSE Biology,Edexcel,core practical,Paper 1,diffusion,osmosis,agar,potato,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Laboratorio de difusión y ósmosis - Discovery Lab" --desc-file tools/trailer/meta/diffusion-es.txt --lang es --tags "Discovery Lab,Biología IGCSE,Edexcel,práctica obligatoria,Paper 1,difusión,ósmosis,agar,patata,MoreHuman Ed"
