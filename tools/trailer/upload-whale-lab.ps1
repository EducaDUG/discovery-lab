# Uploads both Whale Lab trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/us-pathway/high-school/marine-science/module-3-marine-mammal-adaptations/sim-whale-lab"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Whale Lab: Feeding, Echoes and Diving Through Three Oceans - Discovery Lab" --desc-file tools/trailer/meta/whale-lab-en.txt --lang en --tags "Discovery Lab,marine science,high school science,whales,humpback,sperm whale,oceanography,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Laboratorio de ballenas: alimentación, ecos y buceo en tres océanos - Discovery Lab" --desc-file tools/trailer/meta/whale-lab-es.txt --lang es --tags "Discovery Lab,ciencias marinas,ballenas,yubarta,cachalote,oceanografía,MoreHuman Ed"
