# Uploads both Leaf & Bean trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "primary/leap-science/module-28-plant-patterns/sim-leaf-and-bean"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Leaf & Bean: Trees and Seeds - Discovery Lab" --desc-file tools/trailer/meta/leaf-and-bean-en.txt --lang en --tags "Discovery Lab,trees,leaves,bean life cycle,primary science,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "La hoja y la alubia: árboles y semillas - Discovery Lab" --desc-file tools/trailer/meta/leaf-and-bean-es.txt --lang es --tags "Discovery Lab,árboles,hojas,ciclo de la alubia,ciencias primaria,MoreHuman Ed"
