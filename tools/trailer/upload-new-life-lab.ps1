# Uploads both New Life Lab trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/us-pathway/junior-high/usdp-junior-high-life-science-6/term-1/module-6-cell/sim-new-life-lab"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "New Life Lab - Discovery Lab" --desc-file tools/trailer/meta/new-life-lab-en.txt --lang en --tags "Discovery Lab,reproduction,cells,fertilisation,biology,science,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Laboratorio de nueva vida - Discovery Lab" --desc-file tools/trailer/meta/new-life-lab-es.txt --lang es --tags "Discovery Lab,reproducción,células,fecundación,biología,ciencias,MoreHuman Ed"
