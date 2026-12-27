# Uploads both Built for Survival trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/us-pathway/junior-high/usdp-junior-high-life-science-6/term-1/module-4/sim-built-for-survival"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Built for Survival - Discovery Lab" --desc-file tools/trailer/meta/built-for-survival-en.txt --lang en --tags "Discovery Lab,vertebrates,chordates,frogs,mammals,biology,science,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Hechos para sobrevivir - Discovery Lab" --desc-file tools/trailer/meta/built-for-survival-es.txt --lang es --tags "Discovery Lab,vertebrados,cordados,ranas,mamíferos,biología,ciencias,MoreHuman Ed"
