# Uploads both Animal Games trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "primary/leap-science/module-16-animal-differences/sim-animal-games"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Animal Games - Discovery Lab" --desc-file tools/trailer/meta/animal-games-en.txt --lang en --tags "Discovery Lab,science simulation,primary science,animal differences,vertebrates and invertebrates,warm and cold blooded,science for kids,STEM,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Juegos de animales - Discovery Lab" --desc-file tools/trailer/meta/animal-games-es.txt --lang es --tags "Discovery Lab,simulación de ciencias,ciencias primaria,diferencias entre animales,vertebrados e invertebrados,sangre caliente y fría,ciencia para niños,STEM,MoreHuman Ed"
