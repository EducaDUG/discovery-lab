# Uploads both Buddy Boat trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "primary/leap-science/module-24-how-animals-work-together/sim-buddy-boat"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Buddy Boat: How Animals Work Together - Discovery Lab" --desc-file tools/trailer/meta/buddy-boat-en.txt --lang en --tags "Discovery Lab,animal teamwork,dolphins,cleaner fish,sheepdog,primary science,ages 7-8,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Barco amigo: cómo trabajan juntos los animales - Discovery Lab" --desc-file tools/trailer/meta/buddy-boat-es.txt --lang es --tags "Discovery Lab,trabajo en equipo animal,delfines,pez limpiador,perro pastor,ciencias primaria,7-8 años,MoreHuman Ed"
