param(
  [string]$HostName = "192.168.0.12",
  [string]$UserName = "yiban",
  [string]$RemotePath = "/opt/noel-tree/data/db.json"
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$destDir = Join-Path $root "preview-data"
$dest = Join-Path $destDir "db.json"

New-Item -ItemType Directory -Force -Path $destDir | Out-Null

Write-Host "Reading a snapshot from ${UserName}@${HostName}:${RemotePath}" -ForegroundColor Cyan
Write-Host "The remote file is only read, never modified." -ForegroundColor DarkGray

& scp "${UserName}@${HostName}:${RemotePath}" $dest
if ($LASTEXITCODE -ne 0) {
  throw "scp failed with exit code $LASTEXITCODE"
}

$item = Get-Item $dest
Write-Host ("Snapshot saved: {0} ({1:N0} bytes)" -f $item.FullName, $item.Length) -ForegroundColor Green
Write-Host "Next: docker compose -f docker-compose.preview.yml up -d --build" -ForegroundColor Cyan
Write-Host "Open: http://127.0.0.1:4385/preview" -ForegroundColor Cyan
