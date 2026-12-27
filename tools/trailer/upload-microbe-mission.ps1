# Uploads both Microbe Mission trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/us-pathway/junior-high/usdp-junior-high-life-science-6/term-1/module-2-classification/sim-microbe-mission"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Microbe Mission - Discovery Lab" --desc-file tools/trailer/meta/microbe-mission-en.txt --lang en --tags "Discovery Lab,microbes,bacteria,yeast,vaccines,biology,science,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Misión microbio - Discovery Lab" --desc-file tools/trailer/meta/microbe-mission-es.txt --lang es --tags "Discovery Lab,microbios,bacterias,levadura,vacunas,biología,ciencias,MoreHuman Ed"
