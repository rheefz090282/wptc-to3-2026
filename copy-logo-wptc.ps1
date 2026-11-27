$ErrorActionPreference = 'Stop'
$source = 'C:\xampp_baru\htdocs\WPTC-NARC\assets\img\logo-wptc.png'
$destination = Join-Path $PSScriptRoot 'public\assets\img\logo-wptc.png'
if (-not (Test-Path -LiteralPath $source -PathType Leaf)) {
    throw "Logo sumber tidak ditemukan: $source"
}
New-Item -ItemType Directory -Force -Path (Split-Path $destination) | Out-Null
Copy-Item -LiteralPath $source -Destination $destination -Force
Get-Item -LiteralPath $destination | Select-Object FullName,Length
