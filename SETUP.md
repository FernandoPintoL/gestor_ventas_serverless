# Setup Guía — gestorVentas API

## Paso 1: Obtener CONNECTION STRING de Railway

1. Ir a [Railway.app](https://railway.app)
2. Seleccionar el proyecto con la BD PostgreSQL de gestorVentas
3. Hacer click en la BD PostgreSQL
4. En la pestaña "Connect", copiar la URL que empieza con `postgresql://`
5. Guardar en un lugar seguro (usaremos en `.env`)

Ejemplo:
```
postgresql://user:password@railway.internal:5432/gestor_ventas
```

## Paso 2: Preparar variables de entorno

Crear archivo `.env` en la raíz del proyecto:

```env
# Railway PostgreSQL
DATABASE_URL=postgresql://user:password@railway.internal:5432/gestor_ventas

# JWT
JWT_SECRET=tu_super_secret_key_aleatorio_de_32_caracteres_minimo
JWT_EXPIRES_IN=24h

# Server
PORT=8080
NODE_ENV=development
```

**Generar JWT_SECRET seguro:**
```bash
# macOS/Linux
openssl rand -base64 32

# Windows (PowerShell)
[System.Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes([System.Guid]::NewGuid().ToString() + [System.Guid]::NewGuid().ToString()))
```

## Paso 3: Instalar dependencias

```bash
cd D:\SERVERLEES\gestorVentas-api
npm install
```

## Paso 4: Generar cliente Prisma

```bash
npm run prisma:generate
```

Esto crea la carpeta `node_modules/.prisma/client/` con el cliente optimizado para PostgreSQL.

## Paso 5: Verificar conexión

Verificar que el schema.prisma está sincronizado con la BD:

```bash
npm run prisma:studio
```

Se abrirá Prisma Studio en `http://localhost:5555`. Debería mostrar:
- users
- personal_access_tokens
- roles
- permissions
- model_has_roles
- model_has_permissions
- role_has_permissions

Si falta alguna tabla, verificar que las tablas existen en Railway.

## Paso 6: Desarrollo local

```bash
npm run dev
```

Inicia servidor en `http://localhost:8080`.

### Test rápido

```bash
curl http://localhost:8080/health
```

Debería responder:
```json
{"status":"ok"}
```

## Paso 7: Build para producción

```bash
npm run build
```

Genera `dist/` lista para Cloud Functions.

## Paso 8: Deploy en Google Cloud Functions

Requisitos previos:
- Cuenta Google Cloud con billing
- `gcloud` CLI instalado (`gcloud auth login`)
- Proyecto GCP seleccionado (`gcloud config set project PROJECT_ID`)

Deploy:

```bash
npm run deploy -- --set-env-vars \
  DATABASE_URL="postgresql://...",\
  JWT_SECRET="...",\
  JWT_EXPIRES_IN="24h"
```

O manualmente:

```bash
gcloud functions deploy gestorVentas-api \
  --gen2 \
  --runtime=nodejs20 \
  --region=us-central1 \
  --trigger-http \
  --allow-unauthenticated \
  --entry-point=gestorVentasApi \
  --source=. \
  --set-env-vars DATABASE_URL="postgresql://...",JWT_SECRET="...",JWT_EXPIRES_IN="24h"
```

La función estará disponible en:
```
https://us-central1-PROJECT_ID.cloudfunctions.net/gestorVentas-api
```

## Paso 9: Test del API en producción

```bash
curl https://us-central1-PROJECT_ID.cloudfunctions.net/gestorVentas-api/health
```

## Troubleshooting

### Error: `Connect timeout`
- **Problema**: Railway BD no es accesible
- **Solución**:
  - Verificar que `DATABASE_URL` es válida
  - Verificar que Railway BD está activa
  - Conectar con PgAdmin para confirmar acceso

### Error: `relation "users" does not exist`
- **Problema**: Las tablas no existen en la BD
- **Solución**:
  - Verificar que migró Laravel (BD tiene tablas Spatie)
  - Si no, ejecutar migraciones Laravel primero en la BD Railway

### Error: `No such file or directory: .env`
- **Problema**: Falta archivo `.env`
- **Solución**: Copiar de `.env.example` y configurar

### Error: `JWT_SECRET is too short`
- **Problema**: JWT_SECRET < 32 caracteres
- **Solución**: Generar nuevo con `openssl rand -base64 32`

### Prisma schema.prisma mismatch
- **Problema**: `schema.prisma` no coincide con tablas reales
- **Solución**:
  - Si las tablas cambiaron: `npm run prisma:push`
  - Si Prisma está desfasado: actualizar `schema.prisma` manualmente

## Flujo típico de desarrollo

```bash
# 1. Una sola vez: instalar
npm install
npm run prisma:generate

# 2. Cada vez que inicia sesión de desarrollo
npm run dev

# 3. Antes de commit
npm run build

# 4. Deploy a producción
npm run deploy
```

## Variables de entorno para Production (Cloud Functions)

Usar Secret Manager en GCP:

```bash
# Crear secretos
echo -n "postgresql://..." | gcloud secrets create db-url --data-file=-
echo -n "super_secret_key" | gcloud secrets create jwt-secret --data-file=-

# Referencias en deploy
--set-env-vars DATABASE_URL="secret:db-url",JWT_SECRET="secret:jwt-secret"
```

Esto es más seguro que pasar secrets en --set-env-vars.

## Docs adicionales

- [Prisma PostgreSQL](https://www.prisma.io/docs/orm/overview/databases/postgresql)
- [Google Cloud Functions Gen2](https://cloud.google.com/functions/docs/concepts/overview-gen2)
- [Railway PostgreSQL](https://docs.railway.app/databases/postgresql)
- [JWT con Node.js](https://www.npmjs.com/package/jsonwebtoken)
