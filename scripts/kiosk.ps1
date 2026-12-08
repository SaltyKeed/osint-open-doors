# Open-doors launcher (#33, DECISIONS.md, T21): starts the compose, then keeps Edge open in kiosk mode.
# Between two visitors, Alt+F4 closes Edge with every tab the visitor opened; a fresh Edge comes back at once.
# Ctrl+C in this window stops the loop; `docker compose down` stops the containers.
# Run from the repository root: powershell -ExecutionPolicy Bypass -File scripts\kiosk.ps1
$ErrorActionPreference = "Stop"
$url = "http://127.0.0.1:3000"

Set-Location (Split-Path $PSScriptRoot -Parent)
docker compose up -d --build
if ($LASTEXITCODE -ne 0) { throw "docker compose up failed (exit code $LASTEXITCODE)" }

Write-Host "Waiting for $url ..."
$deadline = (Get-Date).AddMinutes(2)
while ($true) {
  try { Invoke-WebRequest $url -UseBasicParsing -TimeoutSec 5 | Out-Null; break }
  catch { if ((Get-Date) -gt $deadline) { throw "$url did not answer within 2 minutes" }; Start-Sleep 2 }
}

while ($true) {
  # A new profile folder for each visitor: Edge starts its own process (so -Wait waits for this window)
  # and nothing of the previous visitor (history, cache, cookies) can be found in it.
  $profileDir = Join-Path $env:TEMP ("osint-kiosk-" + [guid]::NewGuid())
  $started = Get-Date
  Start-Process msedge -Wait -ArgumentList @(
    "--kiosk", $url, "--edge-kiosk-type=fullscreen", "--inprivate",
    "--no-first-run", "--user-data-dir=`"$profileDir`""
  )
  Remove-Item $profileDir -Recurse -Force -ErrorAction SilentlyContinue
  # Edge that closes at once is broken, not closed by hand: stop rather than loop.
  if (((Get-Date) - $started).TotalSeconds -lt 3) { throw "Edge closed right after its start" }
  Write-Host "Edge closed: new session for the next visitor."
}
