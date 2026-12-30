# Uploads both FocusBeat Evidence Desk trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/us-pathway/junior-high/usdp-junior-high-life-science-7/module-1-investigating-living-things/sim-focusbeat-desk"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "FocusBeat Evidence Desk - Can You Trust the Advert? - Discovery Lab" --desc-file tools/trailer/meta/focusbeat-desk-en.txt --lang en --tags "Discovery Lab,Grade 7 science,life science,evaluating claims,experimental design,graphs,scientific method,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "La mesa de pruebas FocusBeat - ¿Te fías del anuncio? - Discovery Lab" --desc-file tools/trailer/meta/focusbeat-desk-es.txt --lang es --tags "Discovery Lab,ciencias 7.º grado,ciencias de la vida,evaluar afirmaciones,diseño experimental,gráficos,método científico,MoreHuman Ed"
