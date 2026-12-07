# Uploads both Spark Workshop trailers to MoreHuman Ed (public). Run from the repo root in Windows PowerShell.
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/a-level-pathway/lower-secondary/science/lower-secondary-stage-2/physics/electricity-and-circuits/sim-circuit-workshop"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Spark Workshop: Series and Parallel Circuits - Discovery Lab" --desc-file tools/trailer/meta/circuit-workshop-en.txt --lang en --tags "Discovery Lab,science simulation,circuits,series and parallel,conductors and insulators,physics,electricity,STEM,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Taller de Chispas: circuitos en serie y en paralelo - Discovery Lab" --desc-file tools/trailer/meta/circuit-workshop-es.txt --lang es --tags "Discovery Lab,simulación de ciencias,circuitos,serie y paralelo,conductores y aislantes,física,electricidad,STEM,MoreHuman Ed"
