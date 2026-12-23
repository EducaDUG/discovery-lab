# Uploads both Lantern Street Run trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "primary/science/primary-2-science/term-1/motion-speed-and-velocity/sim-lantern-street-run"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Lantern Street Run - Position, Speed and Velocity - Discovery Lab" --desc-file tools/trailer/meta/lantern-street-en.txt --lang en --tags "Discovery Lab,Year 6 science,Grade 5 science,speed,velocity,position,distance-time graph,motion,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Ruta de los farolillos - Posición, rapidez y velocidad - Discovery Lab" --desc-file tools/trailer/meta/lantern-street-es.txt --lang es --tags "Discovery Lab,ciencias Año 6,Grado 5,rapidez,velocidad,posición,gráfica distancia-tiempo,movimiento,MoreHuman Ed"
