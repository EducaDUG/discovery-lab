# Uploads both Valley Rain trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "primary/leap-science/module-14-bodies-of-water/sim-valley-rain"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Valley Rain - Discovery Lab" --desc-file tools/trailer/meta/valley-rain-en.txt --lang en --tags "Discovery Lab,science simulation,primary science,water cycle,watershed,rivers and lakes,science for kids,STEM,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Valle de lluvia - Discovery Lab" --desc-file tools/trailer/meta/valley-rain-es.txt --lang es --tags "Discovery Lab,simulación de ciencias,ciencias primaria,ciclo del agua,cuenca,ríos y lagos,ciencia para niños,STEM,MoreHuman Ed"
