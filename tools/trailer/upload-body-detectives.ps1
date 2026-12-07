# Uploads both Body Detectives trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "primary/leap-science/module-19-compared-anatomy/sim-body-detectives"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Body Detectives: Who Is Alike? - Discovery Lab" --desc-file tools/trailer/meta/body-detectives-en.txt --lang en --tags "Discovery Lab,science simulation,primary science,animals,plants,compared anatomy,animal classes,STEM,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Detectives del cuerpo: ¿quién se parece a quién? - Discovery Lab" --desc-file tools/trailer/meta/body-detectives-es.txt --lang es --tags "Discovery Lab,simulación de ciencias,ciencias primaria,animales,plantas,anatomía comparada,clases de animales,STEM,MoreHuman Ed"
