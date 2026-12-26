# Uploads both Year Voyage trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "primary/leap-science/module-36-review-the-year/sim-year-voyage"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Year Voyage - Discovery Lab" --desc-file tools/trailer/meta/year-voyage-en.txt --lang en --tags "Discovery Lab,review,forces,engineering,primary science,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "La travesía del año - Discovery Lab" --desc-file tools/trailer/meta/year-voyage-es.txt --lang es --tags "Discovery Lab,repaso,fuerzas,ingeniería,ciencias primaria,MoreHuman Ed"
