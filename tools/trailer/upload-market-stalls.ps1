# Uploads the Market Stalls trailers (EN + ES). Not run yet.
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
python tools/trailer/youtube_upload.py "secondary/us-pathway/high-school/spanish-1/unit-3-numbers-dates-time/sim-market-stalls/trailer-en.mp4" --title "Market Stalls - Discovery Lab" --desc-file tools/trailer/meta/market-stalls-en.txt --lang en --tags "Discovery Lab,Spanish,learn Spanish,numbers,beginners,MoreHuman Ed"
python tools/trailer/youtube_upload.py "secondary/us-pathway/high-school/spanish-1/unit-3-numbers-dates-time/sim-market-stalls/trailer-es.mp4" --title "Los puestos del mercado - Discovery Lab" --desc-file tools/trailer/meta/market-stalls-es.txt --lang es --tags "Discovery Lab,español,aprender español,números,principiantes,MoreHuman Ed"
