# Uploads both Flower to Seed trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/us-pathway/junior-high/usdp-junior-high-life-science-6/term-1/module-5-green-plant/sim-flower-to-seed"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Flower to Seed - Discovery Lab" --desc-file tools/trailer/meta/flower-to-seed-en.txt --lang en --tags "Discovery Lab,flowers,pollination,seeds,plants,biology,science,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "De la flor a la semilla - Discovery Lab" --desc-file tools/trailer/meta/flower-to-seed-es.txt --lang es --tags "Discovery Lab,flores,polinización,semillas,plantas,biología,ciencias,MoreHuman Ed"
