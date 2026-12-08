# Uploads both Star Forge trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/us-pathway/high-school/earth-science/module-3-earths-place-in-the-universe/sim-birth-of-the-solar-system"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Star Forge: Birth of the Solar System - Discovery Lab" --desc-file tools/trailer/meta/star-forge-en.txt --lang en --tags "Discovery Lab,science simulation,earth science,solar system,solar nebula,nuclear fusion,the Sun,STEM,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Forja Estelar: el nacimiento del Sistema Solar - Discovery Lab" --desc-file tools/trailer/meta/star-forge-es.txt --lang es --tags "Discovery Lab,simulación de ciencias,ciencias de la tierra,sistema solar,nebulosa solar,fusión nuclear,el Sol,STEM,MoreHuman Ed"
