# Uploads both Seed Flyer trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "primary/leap-science/module-29-growing-plants/sim-seed-flyer"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Seed Flyer: Growing Plants - Discovery Lab" --desc-file tools/trailer/meta/seed-flyer-en.txt --lang en --tags "Discovery Lab,seeds,plants,food chain,primary science,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "La semilla voladora: cultivar plantas - Discovery Lab" --desc-file tools/trailer/meta/seed-flyer-es.txt --lang es --tags "Discovery Lab,semillas,plantas,cadena alimentaria,ciencias primaria,MoreHuman Ed"
