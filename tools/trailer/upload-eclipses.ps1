# Uploads both Eclipses trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/us-pathway/high-school/earth-science/module-3-earths-place-in-the-universe/sim-eclipses"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Eclipses: Solar, Lunar and Why Not Every Month - Discovery Lab" --desc-file tools/trailer/meta/eclipses-en.txt --lang en --tags "Discovery Lab,Earth science,high school science,eclipses,solar eclipse,lunar eclipse,corona,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Eclipses: solares, lunares y por qué no cada mes - Discovery Lab" --desc-file tools/trailer/meta/eclipses-es.txt --lang es --tags "Discovery Lab,ciencias de la Tierra,eclipses,eclipse solar,eclipse lunar,corona,MoreHuman Ed"
