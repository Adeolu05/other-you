# Saves the three demo wallets' live results as fixed files in src/data/demo.
# Run from the repo root:  powershell -ExecutionPolicy Bypass -File scripts\snapshot-demos.ps1
$ErrorActionPreference = "Stop"
$site = "https://otheryou.vercel.app"
$wallets = @(
  "8nvyDXqeMmfM5jJyjoy4CYgBbsXNDHtBBf7NaSPccx7M",
  "D3oJwm9BLXeC6SaSZuA6xiMrkTgyNX96Mg2NmJQstVwF",
  "HcoB2qowJdPhtVFsqvngD6tMHMYEgMSikV3civGfevav"
)
$dir = Join-Path $PSScriptRoot "..\src\data\demo"
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$now = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
foreach ($w in $wallets) {
  $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 90 "$site/api/multiverse?wallet=$w"
  $data = $r.Content | ConvertFrom-Json
  if (-not $data.wallet -or $data.error) { throw "Bad result for $w" }
  $data | Add-Member -NotePropertyName snapshotAt -NotePropertyValue $now -Force
  $out = Join-Path $dir "$w.json"
  $json = $data | ConvertTo-Json -Depth 20 -Compress
  [System.IO.File]::WriteAllText($out, $json, (New-Object System.Text.UTF8Encoding $false))
  Write-Host "saved $w ($($data.tradeCount) trades, $([math]::Round($json.Length/1KB)) KB)"
}
