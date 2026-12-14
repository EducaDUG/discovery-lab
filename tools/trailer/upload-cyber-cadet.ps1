# Uploads both Cyber Cadet - Shield Up! trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "primary/computer-skills/primary-2-computer-skills/term-2/chapter-8-computer-security/sim-cyber-cadet"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Cyber Cadet - Shield Up! - Discovery Lab" --desc-file tools/trailer/meta/cyber-cadet-en.txt --lang en --tags "Discovery Lab,online safety,computer security,Year 6 computing,Grade 5,digital footprint,CIA model,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Cadete Cibernético - ¡Escudos arriba! - Discovery Lab" --desc-file tools/trailer/meta/cyber-cadet-es.txt --lang es --tags "Discovery Lab,seguridad en internet,seguridad informática,informática Primaria,huella digital,modelo CIA,MoreHuman Ed"
