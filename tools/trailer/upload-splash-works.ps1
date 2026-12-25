# Uploads both Splash Works trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "primary/leap-science/module-13-the-science-of-water/sim-splash-works"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Splash Works - Discovery Lab" --desc-file tools/trailer/meta/splash-works-en.txt --lang en --tags "Discovery Lab,science simulation,primary science,water,states of water,volume,science for kids,STEM,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "La fábrica del agua - Discovery Lab" --desc-file tools/trailer/meta/splash-works-es.txt --lang es --tags "Discovery Lab,simulación de ciencias,ciencias primaria,agua,estados del agua,volumen,ciencia para niños,STEM,MoreHuman Ed"
