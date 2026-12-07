# Uploads both Circuit Old House trailers to MoreHuman Ed (public). Run from the repo root in Windows PowerShell.
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/a-level-pathway/lower-secondary/science/lower-secondary-stage-2/physics/electricity-and-circuits/sim-circuit-symbols-old-house-parallel"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Circuit Symbols: The Old House Blackout - Discovery Lab" --desc-file tools/trailer/meta/circuit-old-house-en.txt --lang en --tags "Discovery Lab,science simulation,circuits,circuit symbols,series and parallel,physics,electricity,STEM,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Símbolos de circuitos: el apagón de la casa antigua - Discovery Lab" --desc-file tools/trailer/meta/circuit-old-house-es.txt --lang es --tags "Discovery Lab,simulación de ciencias,circuitos,símbolos eléctricos,serie y paralelo,física,electricidad,STEM,MoreHuman Ed"
