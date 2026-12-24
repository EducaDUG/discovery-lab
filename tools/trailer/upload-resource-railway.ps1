# Uploads both Resource Railway trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "primary/leap-science/module-32-resources-around-us/sim-resource-railway"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Resource Railway - Discovery Lab" --desc-file tools/trailer/meta/resource-railway-en.txt --lang en --tags "Discovery Lab,natural resources,renewable,jobs,primary science,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "El tren de los recursos - Discovery Lab" --desc-file tools/trailer/meta/resource-railway-es.txt --lang es --tags "Discovery Lab,recursos naturales,renovable,oficios,ciencias primaria,MoreHuman Ed"
