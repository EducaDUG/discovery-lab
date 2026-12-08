# Uploads both Ranger Home Rescue trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "primary/leap-science/module-2-animal-needs/sim-ranger-home-rescue"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Ranger Home Rescue - Discovery Lab" --desc-file tools/trailer/meta/ranger-home-en.txt --lang en --tags "Discovery Lab,science simulation,primary science,animal needs,animal homes,speed maths,STEM,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Rescate en el valle: hogares de animales - Discovery Lab" --desc-file tools/trailer/meta/ranger-home-es.txt --lang es --tags "Discovery Lab,simulación de ciencias,ciencias primaria,necesidades de los animales,casas de animales,velocidad,STEM,MoreHuman Ed"
