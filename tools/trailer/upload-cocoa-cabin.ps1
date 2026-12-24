# Uploads both Cocoa Cabin Lab trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "primary/leap-science/module-7-more-changes-in-matter/sim-cocoa-cabin"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Cocoa Cabin Lab - Discovery Lab" --desc-file tools/trailer/meta/cocoa-cabin-en.txt --lang en --tags "Discovery Lab,science simulation,primary science,heat and temperature,insulation,mixtures,science for kids,STEM,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Laboratorio de la cabaña del cacao - Discovery Lab" --desc-file tools/trailer/meta/cocoa-cabin-es.txt --lang es --tags "Discovery Lab,simulación de ciencias,ciencias primaria,calor y temperatura,aislantes,mezclas,ciencia para niños,STEM,MoreHuman Ed"
