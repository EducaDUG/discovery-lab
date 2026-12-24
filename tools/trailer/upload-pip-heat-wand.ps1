# Uploads both Pip's Heat Wand trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "primary/leap-science/module-6-how-matter-changes/sim-pip-heat-wand"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Pip's Heat Wand - Discovery Lab" --desc-file tools/trailer/meta/pip-heat-wand-en.txt --lang en --tags "Discovery Lab,science simulation,primary science,melting and freezing,reversible changes,science for kids,STEM,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "La varita de calor de Pip - Discovery Lab" --desc-file tools/trailer/meta/pip-heat-wand-es.txt --lang es --tags "Discovery Lab,simulación de ciencias,ciencias primaria,cambios de la materia,derretir y congelar,ciencia para niños,STEM,MoreHuman Ed"
