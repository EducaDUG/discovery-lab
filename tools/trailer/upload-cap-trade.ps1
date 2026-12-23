# Uploads both Cap & Trade Market trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "secondary/us-pathway/high-school/renewable-energy/module-3-assessing-technologies-and-future-grid/sim-cap-and-trade-market"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Cap & Trade Market - Discovery Lab" --desc-file tools/trailer/meta/cap-trade-en.txt --lang en --tags "Discovery Lab,Renewable Energy,cap and trade,carbon market,emissions trading,carbon price,Kyoto Protocol,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Mercado de topes y comercio - Discovery Lab" --desc-file tools/trailer/meta/cap-trade-es.txt --lang es --tags "Discovery Lab,Energías Renovables,topes y comercio,mercado de carbono,precio del carbono,Protocolo de Kioto,MoreHuman Ed"
