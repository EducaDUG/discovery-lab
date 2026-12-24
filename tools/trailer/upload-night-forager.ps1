# Uploads both Night Forager trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "primary/leap-science/module-26-fitting-into-the-food-chain/sim-night-forager"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Night Forager: Who Eats What? - Discovery Lab" --desc-file tools/trailer/meta/night-forager-en.txt --lang en --tags "Discovery Lab,omnivore,food chain,raccoon,primary science,ages 7-8,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Buscador nocturno: ¿quién come qué? - Discovery Lab" --desc-file tools/trailer/meta/night-forager-es.txt --lang es --tags "Discovery Lab,omnívoro,cadena alimentaria,mapache,ciencias primaria,7-8 años,MoreHuman Ed"
