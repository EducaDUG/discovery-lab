# Uploads both Bones in Motion trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/a-level-pathway/lower-secondary/science/lower-secondary-stage-2/biology/bones-and-the-skeleton/sim-bones-in-motion"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Bones in Motion: The Skeleton Workshop - Discovery Lab" --desc-file tools/trailer/meta/bones-in-motion-en.txt --lang en --tags "Discovery Lab,Year 8 science,Grade 7 science,skeleton,bones,joints,muscles,biology,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Huesos en movimiento: el taller del esqueleto - Discovery Lab" --desc-file tools/trailer/meta/bones-in-motion-es.txt --lang es --tags "Discovery Lab,ciencias,esqueleto,huesos,articulaciones,músculos,biología,MoreHuman Ed"
