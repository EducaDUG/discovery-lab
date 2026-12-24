# Uploads both Sky Machine trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "primary/leap-science/module-12-patterns-on-earth-and-beyond/sim-sky-machine"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Sky Machine - Discovery Lab" --desc-file tools/trailer/meta/sky-machine-en.txt --lang en --tags "Discovery Lab,science simulation,primary science,sun,moon phases,seasons,science for kids,STEM,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "La máquina del cielo - Discovery Lab" --desc-file tools/trailer/meta/sky-machine-es.txt --lang es --tags "Discovery Lab,simulación de ciencias,ciencias primaria,sol,fases de la luna,estaciones,ciencia para niños,STEM,MoreHuman Ed"
