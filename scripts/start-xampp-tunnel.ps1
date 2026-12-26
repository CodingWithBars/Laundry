param(
  [string]$RemoteAddr = "",
  [switch]$Restart
)

$listening = Get-NetTCPConnection -LocalPort 3306 -State Listen -ErrorAction SilentlyContinue
if (-not $listening) {
  Write-Host "MySQL is not listening on port 3306." -ForegroundColor Red
  Write-Host "Open XAMPP Control Panel, click Start next to MySQL, then re-run this script."
  exit 1
}

$existing = Get-Process ngrok -ErrorAction SilentlyContinue
if ($existing) {
  if ($Restart) {
    Write-Host "Stopping existing ngrok process(es)..." -ForegroundColor Yellow
    $existing | Stop-Process -Force -ErrorAction SilentlyContinue
    Start-Sleep -Milliseconds 500
  } else {
    Write-Host "An ngrok process is already running (PID: $(($existing | Select-Object -ExpandProperty Id) -join ', '))." -ForegroundColor Yellow
    Write-Host "Re-run with -Restart to stop it and start a fresh tunnel:"
    Write-Host "  .\scripts\start-xampp-tunnel.ps1 -Restart"
    exit 1
  }
}

$ngrokExe = $null
$cmd = Get-Command ngrok.exe -ErrorAction SilentlyContinue
if ($cmd) {
  $ngrokExe = $cmd.Source
}
if (-not $ngrokExe) {
  $npmExe = Join-Path $env:APPDATA "npm\node_modules\ngrok\bin\ngrok.exe"
  if (Test-Path $npmExe) {
    $ngrokExe = $npmExe
  }
}
if (-not $ngrokExe) {
  Write-Host "ngrok.exe was not found on PATH or in npm global modules." -ForegroundColor Red
  Write-Host "Install ngrok or configure it first, then re-run .\scripts\start-xampp-tunnel.ps1"
  exit 1
}

Write-Host "Starting ngrok TCP tunnel to local XAMPP MySQL (127.0.0.1:3306)..." -ForegroundColor Cyan
Write-Host "Using: $ngrokExe"
Write-Host "Copy the Forwarding address tcp://<HOST>:<PORT> into your Vercel Environment Variables:"
Write-Host "  MYSQL_HOST = <HOST>"
Write-Host "  MYSQL_PORT = <PORT>"
Write-Host "  MYSQL_USER = freshfold_web"
Write-Host "  MYSQL_PASSWORD = <password from sql/setup_tunnel_user.sql>"
Write-Host "  MYSQL_DATABASE = laundry_shop"
Write-Host ""

if ($RemoteAddr) {
  & $ngrokExe tcp "--url=$RemoteAddr" 3306 --log=stdout
} else {
  & $ngrokExe tcp 3306 --log=stdout
}
