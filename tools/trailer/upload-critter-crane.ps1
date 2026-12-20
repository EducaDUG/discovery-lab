# Uploads both Critter Crane trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "primary/leap-science/module-4-engineering-design/sim-critter-crane"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Critter Crane - Discovery Lab" --desc-file tools/trailer/meta/critter-crane-en.txt --lang en --tags "Discovery Lab,science simulation,primary science,engineering design,engineering for kids,build and test,STEM,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Grúa de amigos: ingeniería para niños - Discovery Lab" --desc-file tools/trailer/meta/critter-crane-es.txt --lang es --tags "Discovery Lab,simulación de ciencias,ciencias primaria,diseño de ingeniería,ingeniería para niños,construir y probar,STEM,MoreHuman Ed"
