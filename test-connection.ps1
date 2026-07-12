Write-Host "========================================" -ForegroundColor Cyan
Write-Host "DIAGNOSTICO DE CONEXION DEL SERVIDOR" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

Write-Host "[1] Verificando puerto 8080..." -ForegroundColor Yellow
$portInUse = Get-NetTCPConnection -LocalPort 8080 -ErrorAction SilentlyContinue
if ($portInUse) {
    Write-Host "EXITO: Puerto 8080 esta en uso" -ForegroundColor Green
} else {
    Write-Host "FALLO: Puerto 8080 NO esta en uso (servidor no esta corriendo)" -ForegroundColor Red
}

Write-Host "`n[2] Probando http://localhost:8080/health..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "http://localhost:8080/health" -TimeoutSec 3 -ErrorAction Stop
    Write-Host "EXITO: Respuesta $($response.StatusCode)" -ForegroundColor Green
    Write-Host "Contenido: $($response.Content)" -ForegroundColor Green
} catch {
    Write-Host "FALLO: No hay respuesta en localhost" -ForegroundColor Red
}

Write-Host "`n[3] Probando http://192.168.100.24:8080/health..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "http://192.168.100.24:8080/health" -TimeoutSec 3 -ErrorAction Stop
    Write-Host "EXITO: Respuesta $($response.StatusCode)" -ForegroundColor Green
    Write-Host "Contenido: $($response.Content)" -ForegroundColor Green
} catch {
    Write-Host "FALLO: No hay respuesta en 192.168.100.24" -ForegroundColor Red
    Write-Host "Posibles causas:" -ForegroundColor Yellow
    Write-Host "1. Servidor no esta corriendo" -ForegroundColor Yellow
    Write-Host "2. Firewall bloqueando puerto" -ForegroundColor Yellow
    Write-Host "3. HOST no esta en 0.0.0.0" -ForegroundColor Yellow
}

Write-Host "`n========================================`n" -ForegroundColor Cyan
