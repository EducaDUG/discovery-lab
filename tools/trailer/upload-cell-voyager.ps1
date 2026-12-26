# Uploads both Cell Voyager trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/us-pathway/junior-high/usdp-junior-high-life-science-6/term-1/module-6-cell/sim-cell-voyager"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Cell Voyager - Discovery Lab" --desc-file tools/trailer/meta/cell-voyager-en.txt --lang en --tags "Discovery Lab,cells,mitosis,biology,science,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Viajero Celular - Discovery Lab" --desc-file tools/trailer/meta/cell-voyager-es.txt --lang es --tags "Discovery Lab,células,mitosis,biología,ciencias,MoreHuman Ed"
