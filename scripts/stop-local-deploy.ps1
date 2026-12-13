$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$local = Join-Path $root '.local-deploy'
$specs = @{
    tunnel = 'cloudflared.exe'; gateway = 'node.exe'; backend = 'node.exe'; ai = 'python.exe'
}
foreach ($name in $specs.Keys) {
    $file = Join-Path $local "$name.pid"
    if (Test-Path $file) {
        $processId = [int](Get-Content $file)
        $process = Get-CimInstance Win32_Process -Filter "ProcessId=$processId"
        $expected = switch ($name) {
            tunnel { '*http://127.0.0.1:8080*' }
            gateway { '*scripts/deploy-gateway.cjs*' }
            backend { '*dist/main.js*' }
            ai { '*uvicorn serving.app:app*' }
        }
        if ($process -and $process.Name -eq $specs[$name] -and $process.CommandLine -like $expected) {
            Stop-Process -Id $processId
        }
    }
}
& "$local/pgsql/bin/pg_ctl.exe" -D "$local/pgdata" stop -m fast
