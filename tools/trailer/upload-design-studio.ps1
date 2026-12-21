# Uploads both Design Studio trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "primary/computer-skills/primary-2-computer-skills/term-2/chapter-9-word-processing/sim-design-studio"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Design Studio: Style and Proofread - Discovery Lab" --desc-file tools/trailer/meta/design-studio-en.txt --lang en --tags "Discovery Lab,Year 6 computing,Grade 5 computing,word processing,heading styles,proofreading,find and replace,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Estudio de diseño: estilo y corrección - Discovery Lab" --desc-file tools/trailer/meta/design-studio-es.txt --lang es --tags "Discovery Lab,informática Año 6,Grado 5,procesador de textos,estilos de encabezado,corrección de textos,buscar y reemplazar,MoreHuman Ed"
