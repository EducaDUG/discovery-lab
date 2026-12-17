# Uploads both Night Tracker trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "primary/leap-science/module-3-how-animals-act/sim-night-tracker"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Night Tracker - Discovery Lab" --desc-file tools/trailer/meta/night-tracker-en.txt --lang en --tags "Discovery Lab,science simulation,primary science,animal tracks,animal senses,animal communication,STEM,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Rastreador nocturno: cómo actúan los animales - Discovery Lab" --desc-file tools/trailer/meta/night-tracker-es.txt --lang es --tags "Discovery Lab,simulación de ciencias,ciencias primaria,huellas de animales,sentidos,comunicación animal,STEM,MoreHuman Ed"
