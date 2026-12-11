# Uploads both Sports Day Judge trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "primary/maths/primary-2-maths/module-10-measurement-and-volume/sim-sports-day-length-conversions"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Sports Day Judge - Length Conversions - Discovery Lab" --desc-file tools/trailer/meta/sports-day-en.txt --lang en --tags "Discovery Lab,Year 6 maths,Grade 5 maths,length conversions,metric and customary units,measurement,tape measure,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "El juez del Día de Deportes - Conversión de longitudes - Discovery Lab" --desc-file tools/trailer/meta/sports-day-es.txt --lang es --tags "Discovery Lab,matemáticas Año 6,Grado 5,conversión de longitudes,unidades métricas y usuales,medición,cinta métrica,MoreHuman Ed"
