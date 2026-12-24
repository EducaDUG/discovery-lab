# Uploads both Energy Copter trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "primary/leap-science/module-31-energy/sim-energy-copter"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Energy Copter - Discovery Lab" --desc-file tools/trailer/meta/energy-copter-en.txt --lang en --tags "Discovery Lab,energy,light,heat,primary science,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "El helicóptero de la energía - Discovery Lab" --desc-file tools/trailer/meta/energy-copter-es.txt --lang es --tags "Discovery Lab,energía,luz,calor,ciencias primaria,MoreHuman Ed"
