# Uploads both Lens Station trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/us-pathway/junior-high/usdp-junior-high-life-science-7/module-2-cells-and-the-microscopic-world/sim-lens-station"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Lens Station - Explore Cells with a Microscope - Discovery Lab" --desc-file tools/trailer/meta/lens-station-en.txt --lang en --tags "Discovery Lab,Grade 7 science,life science,cells,microscope,magnification,scale bar,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Estación Lente - Explora células con un microscopio - Discovery Lab" --desc-file tools/trailer/meta/lens-station-es.txt --lang es --tags "Discovery Lab,ciencias 7.º grado,células,microscopio,aumento,barra de escala,MoreHuman Ed"
