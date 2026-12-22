# Uploads both Marine Mammal Adaptations trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/us-pathway/high-school/marine-science/module-3-marine-mammal-adaptations/sim-marine-mammal-adaptations"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Marine Mammal Adaptations: Echolocation, Diving and Staying Warm - Discovery Lab" --desc-file tools/trailer/meta/marine-adaptations-en.txt --lang en --tags "Discovery Lab,marine science,high school science,marine mammals,echolocation,dolphin,adaptations,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Adaptaciones de mamíferos marinos: ecolocalización, buceo y calor - Discovery Lab" --desc-file tools/trailer/meta/marine-adaptations-es.txt --lang es --tags "Discovery Lab,ciencias marinas,mamíferos marinos,ecolocalización,delfín,adaptaciones,MoreHuman Ed"
