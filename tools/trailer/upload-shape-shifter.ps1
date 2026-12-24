# Uploads both Shape Shifter trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "primary/leap-science/module-27-life-cycles/sim-shape-shifter"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Shape Shifter: Live Three Life Cycles - Discovery Lab" --desc-file tools/trailer/meta/shape-shifter-en.txt --lang en --tags "Discovery Lab,life cycles,frog,butterfly,grasshopper,primary science,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Cambiaformas: vive tres ciclos de vida - Discovery Lab" --desc-file tools/trailer/meta/shape-shifter-es.txt --lang es --tags "Discovery Lab,ciclos de vida,rana,mariposa,saltamontes,ciencias primaria,MoreHuman Ed"
