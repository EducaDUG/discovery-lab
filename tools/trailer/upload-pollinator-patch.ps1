# Uploads both Pollinator Patch trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "primary/leap-science/module-35-gardening-for-the-earth/sim-pollinator-patch"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Pollinator Patch - Discovery Lab" --desc-file tools/trailer/meta/pollinator-patch-en.txt --lang en --tags "Discovery Lab,pollinators,compost,gardening,primary science,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "El huerto polinizador - Discovery Lab" --desc-file tools/trailer/meta/pollinator-patch-es.txt --lang es --tags "Discovery Lab,polinizadores,compost,jardín,ciencias primaria,MoreHuman Ed"
