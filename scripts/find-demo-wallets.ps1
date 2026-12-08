# Finds good demo wallets: real traders from trending Solana pools, run through the local app.
# Needs `npm run dev` running. Never prints the API key.
param([int]$Pools = 10, [int]$MaxWallets = 30)
$ErrorActionPreference = "Stop"
$line = Get-Content "$PSScriptRoot\..\.env.local" | Where-Object { $_ -like "COINGECKO_API_KEY=*" } | Select-Object -First 1
$h = @{ "x-cg-pro-api-key" = $line.Substring("COINGECKO_API_KEY=".Length).Trim() }
$b = "https://pro-api.coingecko.com/api/v3/onchain/networks/solana"

$wallets = [System.Collections.Generic.List[string]]::new()
$poolList = (Invoke-RestMethod "$b/trending_pools" -Headers $h).data | Select-Object -First $Pools
foreach ($p in $poolList) {
  $trades = (Invoke-RestMethod "$b/pools/$($p.attributes.address)/trades" -Headers $h).data
  foreach ($t in $trades) {
    $w = $t.attributes.tx_from_address
    if ($w -and -not $wallets.Contains($w)) { $wallets.Add($w) }
  }
}
Write-Host "Testing $([math]::Min($wallets.Count, $MaxWallets)) wallets..."

$rows = @()
foreach ($w in ($wallets | Select-Object -First $MaxWallets)) {
  try {
    $r = Invoke-RestMethod "http://localhost:3000/api/multiverse?wallet=$w" -TimeoutSec 120
    $gap = [math]::Abs($r.now.diamond - $r.now.reality) + [math]::Abs($r.now.oracle - $r.now.reality)
    $rows += [pscustomobject]@{
      Wallet = $w; Verdict = $r.verdict; Trades = $r.tradeCount; Days = $r.series.Count
      Regrets = $r.topRegrets.Count; Reality = [math]::Round($r.now.reality,0); Diamond = [math]::Round($r.now.diamond,0); Oracle = [math]::Round($r.now.oracle,0)
      Drama = [math]::Round($gap,0)
    }
    Write-Host "  ok  $w  $($r.verdict)"
  } catch { $m = try { ($_.ErrorDetails.Message | ConvertFrom-Json).error } catch { $_.Exception.Message }; Write-Host "  --  $w  ($m)" }
}
"`nBest demo candidates (most drama first, needs Regrets > 0 for the swap):"
$rows | Sort-Object Drama -Descending | Format-Table Wallet, Verdict, Trades, Days, Regrets, Reality, Diamond, Oracle -AutoSize
