# Uploads both Muscle Pairs trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/a-level-pathway/lower-secondary/science/lower-secondary-stage-2/biology/bones-and-the-skeleton/sim-muscle-pairs"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Muscle Pairs: The Skeleton Workshop - Discovery Lab" --desc-file tools/trailer/meta/muscle-pairs-en.txt --lang en --tags "Discovery Lab,Year 8 science,Grade 7 science,muscles,tendons,joints,antagonistic muscles,biology,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Parejas de músculos: el taller del brazo robot - Discovery Lab" --desc-file tools/trailer/meta/muscle-pairs-es.txt --lang es --tags "Discovery Lab,ciencias,músculos,tendones,articulaciones,músculos antagonistas,biología,MoreHuman Ed"
