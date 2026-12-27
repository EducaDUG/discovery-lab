# Uploads both Roots and Soil trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/us-pathway/junior-high/usdp-junior-high-life-science-6/term-1/module-5-green-plant/sim-roots-and-soil"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Roots and Soil - Discovery Lab" --desc-file tools/trailer/meta/roots-and-soil-en.txt --lang en --tags "Discovery Lab,roots,soil,plants,nutrients,biology,science,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Raíces y suelo - Discovery Lab" --desc-file tools/trailer/meta/roots-and-soil-es.txt --lang es --tags "Discovery Lab,raíces,suelo,plantas,nutrientes,biología,ciencias,MoreHuman Ed"
