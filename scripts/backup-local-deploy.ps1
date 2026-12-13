$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
Set-Location -LiteralPath $root
$local = Join-Path $root '.local-deploy'
$destination = Join-Path $local ('backups/' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
New-Item -ItemType Directory -Path $destination -Force | Out-Null
try {
    $env:PGPASSWORD = Get-Content "$local/db-password.txt" -Raw
    & "$local/pgsql/bin/pg_dump.exe" -h 127.0.0.1 -p 55432 -U fwp -d fwp -Fc -f "$destination/database.dump"
    if ($LASTEXITCODE) { throw 'Database backup failed' }
} finally { Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue }
if (Test-Path "$root/backend/uploads") {
    Copy-Item -LiteralPath "$root/backend/uploads" -Destination "$destination/uploads" -Recurse
}
Copy-Item -LiteralPath "$root/backend/.env" -Destination "$destination/backend.env"
Write-Host "Backup created: $destination (contains private data and secrets; keep private)."
