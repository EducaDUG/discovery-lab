# Uploads both Cyber Chief - Defend the Headquarters trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "primary/computer-skills/primary-2-computer-skills/term-2/chapter-8-computer-security/sim-cyber-chief"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Cyber Chief - Defend the Headquarters - Discovery Lab" --desc-file tools/trailer/meta/cyber-chief-en.txt --lang en --tags "Discovery Lab,passwords,encryption,data breach,digital citizenship,Year 6 computing,Grade 5,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Comandante Cibernético - Defiende el cuartel - Discovery Lab" --desc-file tools/trailer/meta/cyber-chief-es.txt --lang es --tags "Discovery Lab,contraseñas,cifrado,filtración de datos,ciudadanía digital,informática Primaria,MoreHuman Ed"
