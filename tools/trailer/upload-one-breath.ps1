# Uploads both One Breath trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/a-level-pathway/lower-secondary/science/lower-secondary-stage-2/biology/breathing-and-respiration/sim-one-breath"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "One Breath: Breathing and Respiration - Discovery Lab" --desc-file tools/trailer/meta/one-breath-en.txt --lang en --tags "Discovery Lab,breathing and respiration,lower secondary biology,aerobic respiration,gas exchange,alveoli,diaphragm,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Una respiración: ventilación y respiración celular - Discovery Lab" --desc-file tools/trailer/meta/one-breath-es.txt --lang es --tags "Discovery Lab,respiración celular,ventilación pulmonar,biología,intercambio de gases,alvéolos,diafragma,MoreHuman Ed"
