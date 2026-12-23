# Uploads both Bone Budget trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/a-level-pathway/lower-secondary/science/lower-secondary-stage-2/biology/bones-and-the-skeleton/sim-bone-budget"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Bone Budget: Evolve a Skeleton - Discovery Lab" --desc-file tools/trailer/meta/bone-budget-en.txt --lang en --tags "Discovery Lab,Year 8 science,Grade 7 science,skeleton,bones,natural selection,evolution,adaptation,biology,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Presupuesto de huesos: evoluciona un esqueleto - Discovery Lab" --desc-file tools/trailer/meta/bone-budget-es.txt --lang es --tags "Discovery Lab,ciencias,esqueleto,huesos,selección natural,evolución,adaptación,biología,MoreHuman Ed"
