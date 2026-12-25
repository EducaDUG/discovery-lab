# Uploads both Bay Rescue trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "primary/leap-science/module-34-caring-for-the-earth/sim-bay-rescue"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Bay Rescue - Discovery Lab" --desc-file tools/trailer/meta/bay-rescue-en.txt --lang en --tags "Discovery Lab,pollution,recycling,conservation,primary science,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Rescate en la bahía - Discovery Lab" --desc-file tools/trailer/meta/bay-rescue-es.txt --lang es --tags "Discovery Lab,contaminación,reciclaje,conservación,ciencias primaria,MoreHuman Ed"
