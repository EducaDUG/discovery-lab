# Uploads both Result Inspector trailers to MoreHuman Ed (public).
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
$sim = "primary/computer-skills/primary-2-computer-skills/term-2/chapter-7-search-engines/sim-result-inspector"
python tools/trailer/youtube_upload.py "$sim/trailer-en.mp4" --title "Result Inspector - Discovery Lab" --desc-file tools/trailer/meta/result-inspector-en.txt --lang en --tags "Discovery Lab,digital literacy,search engines,sponsored results,AI summaries,reliable sources,computer science,primary,MoreHuman Ed"
python tools/trailer/youtube_upload.py "$sim/trailer-es.mp4" --title "Inspector de resultados - Discovery Lab" --desc-file tools/trailer/meta/result-inspector-es.txt --lang es --tags "Discovery Lab,alfabetización digital,buscadores,resultados patrocinados,resúmenes de IA,fuentes fiables,informática,primaria,MoreHuman Ed"
