# Uploads both World Shaper trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "primary/leap-science/module-9-biomes-around-the-world/sim-world-shaper"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "World Shaper - Discovery Lab" --desc-file tools/trailer/meta/world-shaper-en.txt --lang en --tags "Discovery Lab,science simulation,primary science,biomes,climate,habitats,science for kids,STEM,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Creador de mundos - Discovery Lab" --desc-file tools/trailer/meta/world-shaper-es.txt --lang es --tags "Discovery Lab,simulación de ciencias,ciencias primaria,biomas,clima,hábitats,ciencia para niños,STEM,MoreHuman Ed"
