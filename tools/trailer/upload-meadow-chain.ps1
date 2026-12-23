# Uploads both Meadow Chain trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "primary/leap-science/module-25-follow-the-food-chain/sim-meadow-chain"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Meadow Chain: Follow the Food Chain - Discovery Lab" --desc-file tools/trailer/meta/meadow-chain-en.txt --lang en --tags "Discovery Lab,food chain,herbivore,carnivore,bird of prey,primary science,ages 7-8,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Cadena del prado: sigue la cadena alimentaria - Discovery Lab" --desc-file tools/trailer/meta/meadow-chain-es.txt --lang es --tags "Discovery Lab,cadena alimentaria,herbívoro,carnívoro,ave rapaz,ciencias primaria,7-8 años,MoreHuman Ed"
