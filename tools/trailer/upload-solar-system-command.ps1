# Uploads both Solar System Command trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/us-pathway/high-school/earth-science/module-3-earths-place-in-the-universe/sim-solar-system-command"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Solar System Command - Discovery Lab" --desc-file tools/trailer/meta/solar-system-command-en.txt --lang en --tags "Discovery Lab,science simulation,earth science,astronomy,eclipses,Kepler's laws,the Sun,STEM,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Comando del Sistema Solar - Discovery Lab" --desc-file tools/trailer/meta/solar-system-command-es.txt --lang es --tags "Discovery Lab,simulación de ciencias,ciencias de la Tierra,astronomía,eclipses,leyes de Kepler,el Sol,STEM,MoreHuman Ed"
