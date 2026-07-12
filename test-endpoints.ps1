# Test de endpoints gestorVentas API - PowerShell
# Usar: .\test-endpoints.ps1

$BASE_URL = "http://localhost:8080"
$PLATFORM = "web"

Write-Host "=========================================="
Write-Host "Testing gestorVentas API"
Write-Host "=========================================="

# 1. Health check
Write-Host "`n✓ 1. Health check"
$health = Invoke-RestMethod -Method Get -Uri "$BASE_URL/health"
$health | ConvertTo-Json

# 2. Login
Write-Host "`n✓ 2. Login"
$loginBody = @{
    email_or_username = "admin@example.com"
    password = "password123"
    platform = $PLATFORM
} | ConvertTo-Json

$loginResponse = Invoke-RestMethod -Method Post -Uri "$BASE_URL/auth/login" `
    -ContentType "application/json" `
    -Body $loginBody

$TOKEN = $loginResponse.token

if (-not $TOKEN) {
    Write-Host "❌ Error en login. Verifica credenciales."
    exit 1
}

Write-Host "Token obtenido: $($TOKEN.Substring(0, 30))..."

# 3. Get current user
Write-Host "`n✓ 3. Get current user"
$userResponse = Invoke-RestMethod -Method Get -Uri "$BASE_URL/auth/user" `
    -Headers @{"Authorization" = "Bearer $TOKEN"}
$userResponse | ConvertTo-Json

# 4. List users
Write-Host "`n✓ 4. List usuarios"
$usersResponse = Invoke-RestMethod -Method Get -Uri "$BASE_URL/usuarios?page=1&limit=10" `
    -Headers @{"Authorization" = "Bearer $TOKEN"}
$usersResponse | ConvertTo-Json

# 5. List roles
Write-Host "`n✓ 5. List roles"
$rolesResponse = Invoke-RestMethod -Method Get -Uri "$BASE_URL/usuarios/admin/roles" `
    -Headers @{"Authorization" = "Bearer $TOKEN"}
$rolesResponse | ConvertTo-Json

# 6. List permissions
Write-Host "`n✓ 6. List permissions"
$permissionsResponse = Invoke-RestMethod -Method Get -Uri "$BASE_URL/usuarios/admin/permissions" `
    -Headers @{"Authorization" = "Bearer $TOKEN"}
$permissionsResponse | ConvertTo-Json

# 7. Logout
Write-Host "`n✓ 7. Logout"
$logoutResponse = Invoke-RestMethod -Method Post -Uri "$BASE_URL/auth/logout" `
    -Headers @{"Authorization" = "Bearer $TOKEN"} `
    -ContentType "application/json"
$logoutResponse | ConvertTo-Json

# 8. Try to access with revoked token
Write-Host "`n✓ 8. Try to access with revoked token (debe fallar)"
try {
    $revokedResponse = Invoke-RestMethod -Method Get -Uri "$BASE_URL/auth/user" `
        -Headers @{"Authorization" = "Bearer $TOKEN"}
} catch {
    Write-Host $_.Exception.Response.StatusCode
    Write-Host $_.ErrorDetails.Message
}

Write-Host "`n=========================================="
Write-Host "✓ Tests completados"
Write-Host "=========================================="
