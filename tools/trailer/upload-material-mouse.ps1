# Uploads both Material Mouse trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "primary/leap-science/module-5-introduction-to-matter/sim-material-mouse"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Material Mouse - Discovery Lab" --desc-file tools/trailer/meta/material-mouse-en.txt --lang en --tags "Discovery Lab,science simulation,primary science,properties of matter,float and sink,science for kids,STEM,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Ratón de materiales: ciencia para niños - Discovery Lab" --desc-file tools/trailer/meta/material-mouse-es.txt --lang es --tags "Discovery Lab,simulación de ciencias,ciencias primaria,propiedades de la materia,flotar y hundirse,ciencia para niños,STEM,MoreHuman Ed"
