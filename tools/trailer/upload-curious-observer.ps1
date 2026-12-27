# Uploads both Curious Observer trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/us-pathway/junior-high/usdp-junior-high-life-science-6/term-1/module-1/sim-curious-observer"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Curious Observer - Discovery Lab" --desc-file tools/trailer/meta/curious-observer-en.txt --lang en --tags "Discovery Lab,observation,scientific method,biology,science,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Observador curioso - Discovery Lab" --desc-file tools/trailer/meta/curious-observer-es.txt --lang es --tags "Discovery Lab,observación,método científico,biología,ciencias,MoreHuman Ed"
