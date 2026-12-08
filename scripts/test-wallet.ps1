# Checks that CoinGecko wallet trades works on Solana. Never prints the key.
param([string]$Wallet = "")
$ErrorActionPreference = "Stop"
$line = Get-Content "$PSScriptRoot\..\.env.local" | Where-Object { $_ -like "COINGECKO_API_KEY=*" } | Select-Object -First 1
$key = $line.Substring("COINGECKO_API_KEY=".Length).Trim()
$h = @{ "x-cg-pro-api-key" = $key; "accept" = "application/json" }
$b = "https://pro-api.coingecko.com/api/v3"

if (-not $Wallet) {
  $pool = (Invoke-RestMethod "$b/onchain/networks/solana/trending_pools" -Headers $h).data[0].attributes.address
  Write-Host "Trending pool: $pool"
  $Wallet = (Invoke-RestMethod "$b/onchain/networks/solana/pools/$pool/trades" -Headers $h).data[0].attributes.tx_from_address
}
Write-Host "Wallet: $Wallet"

try {
  $r = Invoke-RestMethod "$b/onchain/networks/solana/wallets/$Wallet/trades?per_page=5" -Headers $h
  Write-Host "RESULT: OK, trades returned: $($r.data.Count), more pages: $([bool]$r.meta.next_cursor)"
  $r.data | Select-Object -First 3 | ForEach-Object {
    $a = $_.attributes
    Write-Host "$($a.block_timestamp) $($a.kind) $($a.from_token_address.Substring(0,6)) -> $($a.to_token_address.Substring(0,6)) usd=$($a.volume_in_usd)"
  }
  foreach ($back in 30, 60, 90, 120, 180, 270, 365) {
    $f = (Get-Date).AddDays(-$back - 29).ToString("yyyy-MM-dd"); $t = (Get-Date).AddDays(-$back).ToString("yyyy-MM-dd")
    try {
      $rr = Invoke-RestMethod "$b/onchain/networks/solana/wallets/$Wallet/trades?from=$f&to=$t&per_page=300" -Headers $h
      Write-Host ("History {0} to {1}: {2} trades{3}" -f $f, $t, $rr.data.Count, $(if ($rr.meta.next_cursor) { " (more pages)" } else { "" }))
    } catch { Write-Host "History $f to $t FAILED $($_.Exception.Response.StatusCode.value__)" }
  }
} catch {
  Write-Host "RESULT: FAILED  $($_.Exception.Response.StatusCode.value__)  $($_.ErrorDetails.Message)"
}
