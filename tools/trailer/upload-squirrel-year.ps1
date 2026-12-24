# Uploads both Squirrel Year trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "primary/leap-science/module-8-animal-habitats/sim-squirrel-year"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Squirrel Year - Discovery Lab" --desc-file tools/trailer/meta/squirrel-year-en.txt --lang en --tags "Discovery Lab,science simulation,primary science,animal habitats,squirrels,seasons,science for kids,STEM,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "El año de la ardilla - Discovery Lab" --desc-file tools/trailer/meta/squirrel-year-es.txt --lang es --tags "Discovery Lab,simulación de ciencias,ciencias primaria,hábitats de los animales,ardillas,estaciones,ciencia para niños,STEM,MoreHuman Ed"
