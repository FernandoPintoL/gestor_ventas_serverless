#!/bin/bash

# Test de endpoints gestorVentas API
# Usar: bash test-endpoints.sh

BASE_URL="http://localhost:8080"
PLATFORM="web"

echo "=========================================="
echo "Testing gestorVentas API"
echo "=========================================="

# 1. Health check
echo -e "\n✓ 1. Health check"
curl -X GET "$BASE_URL/health" | jq .

# 2. Login
echo -e "\n\n✓ 2. Login (cambiar credenciales según tu BD)"
TOKEN=$(curl -s -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "email_or_username": "admin@example.com",
    "password": "password123",
    "platform": "'"$PLATFORM"'"
  }' | jq -r '.token')

if [ "$TOKEN" = "null" ] || [ -z "$TOKEN" ]; then
  echo "❌ Error en login. Verifica credenciales."
  exit 1
fi

echo "Token obtenido: ${TOKEN:0:30}..."

# 3. Get current user
echo -e "\n\n✓ 3. Get current user"
curl -s -X GET "$BASE_URL/auth/user" \
  -H "Authorization: Bearer $TOKEN" | jq .

# 4. List users
echo -e "\n\n✓ 4. List usuarios (page 1, limit 10)"
curl -s -X GET "$BASE_URL/usuarios?page=1&limit=10" \
  -H "Authorization: Bearer $TOKEN" | jq .

# 5. Create user
echo -e "\n\n✓ 5. Create usuario (reemplazar valores)"
curl -s -X POST "$BASE_URL/usuarios" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Juan Pérez",
    "email": "juan@example.com",
    "usernick": "juan123",
    "password": "secure_password_123"
  }' | jq .

# 6. List roles
echo -e "\n\n✓ 6. List roles"
curl -s -X GET "$BASE_URL/usuarios/admin/roles" \
  -H "Authorization: Bearer $TOKEN" | jq .

# 7. List permissions
echo -e "\n\n✓ 7. List permissions"
curl -s -X GET "$BASE_URL/usuarios/admin/permissions" \
  -H "Authorization: Bearer $TOKEN" | jq .

# 8. Logout
echo -e "\n\n✓ 8. Logout"
curl -s -X POST "$BASE_URL/auth/logout" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" | jq .

# 9. Try to access with revoked token
echo -e "\n\n✓ 9. Try to access with revoked token (debe fallar)"
curl -s -X GET "$BASE_URL/auth/user" \
  -H "Authorization: Bearer $TOKEN" | jq .

echo -e "\n\n=========================================="
echo "✓ Tests completados"
echo "=========================================="
