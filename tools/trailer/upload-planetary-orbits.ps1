# Uploads both Planetary Orbits trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/us-pathway/high-school/earth-science/module-3-earths-place-in-the-universe/sim-planetary-orbits"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Planetary Orbits: Gravity, Ellipses and Kepler's Laws - Discovery Lab" --desc-file tools/trailer/meta/planetary-orbits-en.txt --lang en --tags "Discovery Lab,Earth science,high school science,planetary orbits,gravity,Kepler's laws,ellipse,seasons,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Órbitas planetarias: gravedad, elipses y leyes de Kepler - Discovery Lab" --desc-file tools/trailer/meta/planetary-orbits-es.txt --lang es --tags "Discovery Lab,ciencias de la Tierra,órbitas planetarias,gravedad,leyes de Kepler,elipse,estaciones,MoreHuman Ed"
