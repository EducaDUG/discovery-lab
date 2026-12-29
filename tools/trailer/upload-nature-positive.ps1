# Uploads both Nature Positive trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/us-pathway/high-school/environmental-science/sim-nature-positive"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Nature Positive - Discovery Lab" --desc-file tools/trailer/meta/nature-positive-en.txt --lang en --tags "Discovery Lab,Nature Positive,biodiversity,environmental science,sustainability,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Positivo para la Naturaleza - Discovery Lab" --desc-file tools/trailer/meta/nature-positive-es.txt --lang es --tags "Discovery Lab,Naturaleza,biodiversidad,ciencias ambientales,sostenibilidad,MoreHuman Ed"
