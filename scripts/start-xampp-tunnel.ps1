param(
  [string]$RemoteAddr = ""
)

$listening = Get-NetTCPConnection -LocalPort 3306 -State Listen -ErrorAction SilentlyContinue
if (-not $listening) {
  Write-Host "MySQL is not listening on port 3306." -ForegroundColor Red
  Write-Host "Open XAMPP Control Panel, click Start next to MySQL, then re-run this script."
  exit 1
}

$ngrokCmd = Get-Command ngrok -ErrorAction SilentlyContinue
if (-not $ngrokCmd) {
  Write-Host "ngrok was not found on PATH." -ForegroundColor Red
  Write-Host "Install ngrok or configure it first, then re-run .\scripts\start-xampp-tunnel.ps1"
  exit 1
}

Write-Host "Starting ngrok TCP tunnel to local XAMPP MySQL (127.0.0.1:3306)..." -ForegroundColor Cyan
Write-Host "Copy the Forwarding address tcp://<HOST>:<PORT> into your Vercel Environment Variables:"
Write-Host "  MYSQL_HOST = <HOST>"
Write-Host "  MYSQL_PORT = <PORT>"
Write-Host "  MYSQL_USER = freshfold_web"
Write-Host "  MYSQL_PASSWORD = <password from sql/setup_tunnel_user.sql>"
Write-Host "  MYSQL_DATABASE = laundry_shop"
Write-Host ""

if ($RemoteAddr) {
  & ngrok tcp "--remote-addr=$RemoteAddr" 3306
} else {
  & ngrok tcp 3306
}
