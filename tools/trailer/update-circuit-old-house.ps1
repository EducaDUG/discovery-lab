# Rewrites both Circuit Old House trailer descriptions (short link). Run from the repo root in Windows PowerShell.
Set-Location (Resolve-Path "$PSScriptRoot\..\..")
python tools/trailer/youtube_upload.py --update szoeg9wiP94 --desc-file tools/trailer/meta/circuit-old-house-en.txt
python tools/trailer/youtube_upload.py --update dnQQCudu-ds --desc-file tools/trailer/meta/circuit-old-house-es.txt
