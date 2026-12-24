# Uploads both Tiny Sub trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "primary/leap-science/module-10-aquatic-habitats/sim-tiny-sub"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Tiny Sub - Discovery Lab" --desc-file tools/trailer/meta/tiny-sub-en.txt --lang en --tags "Discovery Lab,science simulation,primary science,aquatic habitats,wetlands,living things,science for kids,STEM,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "El minisubmarino - Discovery Lab" --desc-file tools/trailer/meta/tiny-sub-es.txt --lang es --tags "Discovery Lab,simulación de ciencias,ciencias primaria,hábitats acuáticos,humedales,seres vivos,ciencia para niños,STEM,MoreHuman Ed"
