param([switch]$Rebuild, [string]$PublicUrl = '')
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
Set-Location -LiteralPath $root
$local = Join-Path $root '.local-deploy'
if (!(Test-Path "$root/backend/.env")) { throw 'Run node scripts/init-local-deploy.cjs first.' }
$backendConfig = Get-Content "$root/backend/.env" -Raw
$backendPort = 3000
if ($backendConfig -match '(?m)^PORT=(\d+)\s*$') { $backendPort = [int]$matches[1] }
if ($backendPort -lt 1 -or $backendPort -gt 65535) { throw 'Invalid backend port' }
function Running-Port([int]$Port) {
    return [bool](Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue)
}
function Launch([string]$Name, [string]$File, [string]$Arguments, [string]$Directory) {
    $process = Start-Process -FilePath $File -ArgumentList $Arguments -WorkingDirectory $Directory -WindowStyle Hidden -RedirectStandardOutput "$local/$Name.out.log" -RedirectStandardError "$local/$Name.err.log" -PassThru
    Set-Content "$local/$Name.pid" $process.Id
}
if (!(Running-Port 55432)) {
    & "$local/pgsql/bin/pg_ctl.exe" -D "$local/pgdata" -l "$local/postgres.log" -o '-h 127.0.0.1 -p 55432' start
    if ($LASTEXITCODE) { throw 'PostgreSQL failed to start' }
}
if (!(Running-Port 8000)) { Launch 'ai' (Get-Command python).Source '-m uvicorn serving.app:app --host 127.0.0.1 --port 8000' $root }
if (!(Running-Port $backendPort)) { Launch 'backend' (Get-Command node).Source 'dist/main.js' "$root/backend" }
if (!(Running-Port 8080)) { Launch 'gateway' (Get-Command node).Source 'scripts/deploy-gateway.cjs' $root }
if (!$PublicUrl -and (Test-Path "$local/domain-url.txt")) { $PublicUrl = (Get-Content "$local/domain-url.txt" -Raw).Trim() }
if ($PublicUrl) {
    $uri = [uri]$PublicUrl
    if (!$uri.IsAbsoluteUri -or $uri.Scheme -ne 'https' -or !$uri.Host -or $uri.AbsolutePath -ne '/' -or $uri.Query -or $uri.UserInfo -or $uri.Fragment) { throw 'PublicUrl must be an HTTPS origin, for example https://app.example.com' }
    $PublicUrl = $PublicUrl.TrimEnd('/')
    Set-Content "$local/domain-url.txt" $PublicUrl
}
$tunnel = Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'cloudflared.exe' -and $_.CommandLine -like '*http://127.0.0.1:8080*' }
if (!$PublicUrl -and !$tunnel) {
    Launch 'tunnel' (Get-Command cloudflared).Source 'tunnel --url http://127.0.0.1:8080 --no-autoupdate --protocol http2' $root
    $Rebuild = $true
}
$url = $PublicUrl
for ($attempt = 0; !$url -and $attempt -lt 45; $attempt++) {
    $log = Get-Content "$local/tunnel.err.log" -Raw -ErrorAction SilentlyContinue
    $url = [regex]::Match([string]$log, 'https://[a-z0-9-]+\.trycloudflare\.com').Value
    if ($url) { break }
    Start-Sleep -Seconds 1
}
if (!$url) { throw 'No tunnel URL. Check .local-deploy/tunnel.err.log' }
if (!(Test-Path "$local/public-url.txt") -or (Get-Content "$local/public-url.txt" -Raw).Trim() -ne $url) { $Rebuild = $true }
Set-Content "$local/public-url.txt" $url
if ($Rebuild) {
    $jdk = Get-ChildItem "$env:USERPROFILE/.gradle/jdks" -Directory | Where-Object { $_.Name -match '-25-' } | Select-Object -First 1
    if ($jdk) { $env:JAVA_HOME = $jdk.FullName }
    & "$root/android/gradlew.bat" -p "$root/android" :app:assembleDebug "-PFWP_BACKEND_BASE_URL=$url/" "-PFWP_AI_BASE_URL=$url/ai/" --console=plain *> "$local/android-build.log"
    if ($LASTEXITCODE) { throw 'APK build failed. Check .local-deploy/android-build.log' }
    Copy-Item -LiteralPath "$root/android/app/build/outputs/apk/debug/app-debug.apk" -Destination "$local/FriendWithPTIT-latest.apk" -Force
}
$healthy = $false
for ($attempt = 0; $attempt -lt 45; $attempt++) {
    try {
        $health = Invoke-RestMethod "http://127.0.0.1:$backendPort/healthz" -TimeoutSec 2
        if ($health.status -eq 'ok') { $healthy = $true; break }
    } catch { }
    Start-Sleep -Seconds 1
}
if (!$healthy) { throw 'Backend/database not ready. Check backend.err.log' }
$health = Invoke-RestMethod "$url/healthz" -TimeoutSec 30
if ($health.status -ne 'ok') { throw 'Public endpoint is not healthy' }
Write-Host "Ready: $url"
Write-Host "APK: $url/download/FriendWithPTIT-latest.apk"
if (!$PublicUrl) { Write-Host 'A new tunnel after reboot has a new URL: friends must install the newly built APK.' }
