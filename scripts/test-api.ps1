# Calls the local app API and prints a short summary. Needs `npm run dev` running.
param([string]$Wallet = "AxELGjYGTfLmqERjhhc2p6rtLCHT7bmzmfjDAYzQnkF2")
$sw = [Diagnostics.Stopwatch]::StartNew()
try {
  $r = Invoke-RestMethod "http://localhost:3000/api/multiverse?wallet=$Wallet" -TimeoutSec 180
} catch {
  Write-Host "FAILED: $($_.Exception.Message) $($_.ErrorDetails.Message)"; exit 1
}
Write-Host "Took $([math]::Round($sw.Elapsed.TotalSeconds,1))s"
Write-Host "Verdict: $($r.verdict)   Trade legs: $($r.tradeCount)   Days: $($r.series.Count)"
Write-Host ("Reality {0:N2} | Diamond {1:N2} | Oracle {2:N2}" -f $r.now.reality, $r.now.diamond, $r.now.oracle)
if ($r.biggestRegret) { Write-Host ("Biggest regret: sold {0:N2}, worth {1:N2} now, token {2}" -f $r.biggestRegret.soldForUsd, $r.biggestRegret.worthNowUsd, $r.biggestRegret.token) }
if ($r.biggestSave) { Write-Host ("Best escape: sold {0:N2}, worth {1:N2} now, token {2}" -f $r.biggestSave.soldForUsd, $r.biggestSave.worthNowUsd, $r.biggestSave.token) }
$r.habits | ForEach-Object { Write-Host "Habit: $($_.title) - $($_.detail)" }
