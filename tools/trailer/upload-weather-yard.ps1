# Uploads both Weather Yard trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "primary/leap-science/module-11-weather-and-climate/sim-weather-yard"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Weather Yard - Discovery Lab" --desc-file tools/trailer/meta/weather-yard-en.txt --lang en --tags "Discovery Lab,science simulation,primary science,weather,climate,weather chart,science for kids,STEM,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "La estación del tiempo - Discovery Lab" --desc-file tools/trailer/meta/weather-yard-es.txt --lang es --tags "Discovery Lab,simulación de ciencias,ciencias primaria,tiempo,clima,gráfica del tiempo,ciencia para niños,STEM,MoreHuman Ed"
