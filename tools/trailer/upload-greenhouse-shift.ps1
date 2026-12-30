# Uploads both Greenhouse Shift trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/us-pathway/junior-high/usdp-junior-high-life-science-7/module-1-investigating-living-things/sim-greenhouse-shift"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Greenhouse Shift - A Fair Test with Bean Plants - Discovery Lab" --desc-file tools/trailer/meta/greenhouse-shift-en.txt --lang en --tags "Discovery Lab,Grade 7 science,life science,fair test,variables,plants and light,scientific method,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Turno de invernadero - Una prueba justa con judías - Discovery Lab" --desc-file tools/trailer/meta/greenhouse-shift-es.txt --lang es --tags "Discovery Lab,ciencias 7.º grado,ciencias de la vida,prueba justa,variables,plantas y luz,método científico,MoreHuman Ed"
