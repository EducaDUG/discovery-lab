# Uploads both Gadget Workshop trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "primary/leap-science/module-33-resources-and-technology/sim-gadget-workshop"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Gadget Workshop - Discovery Lab" --desc-file tools/trailer/meta/gadget-workshop-en.txt --lang en --tags "Discovery Lab,technology,computer parts,conservation,primary science,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "El taller de inventos - Discovery Lab" --desc-file tools/trailer/meta/gadget-workshop-es.txt --lang es --tags "Discovery Lab,tecnología,ordenador,ahorro,ciencias primaria,MoreHuman Ed"
