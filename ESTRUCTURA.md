# Estructura del Proyecto gestorVentas API

```
D:\SERVERLEES\gestorVentas-api/
│
├── src/
│   ├── index.ts                    ← Entry point (Cloud Function + dev server)
│   ├── app.ts                      ← Configuración Express
│   │
│   ├── routes/
│   │   ├── auth.routes.ts          ← Rutas: POST /login, GET /user, etc.
│   │   └── users.routes.ts         ← Rutas: CRUD usuarios + roles + permisos
│   │
│   ├── controllers/
│   │   ├── auth.controller.ts      ← Handlers para auth
│   │   └── users.controller.ts     ← Handlers para usuarios
│   │
│   ├── services/
│   │   ├── auth.service.ts         ← Lógica: login, logout, refresh, getUserWithRoles
│   │   └── users.service.ts        ← Lógica: CRUD + asignar roles/permisos
│   │
│   ├── middleware/
│   │   ├── authenticate.ts         ← Verifica JWT + carga usuario
│   │   ├── authorize.ts            ← Verifica permisos (via roles o directos)
│   │   └── platform.ts             ← Valida can_access_web / can_access_mobile
│   │
│   ├── schemas/
│   │   ├── auth.schema.ts          ← Validaciones Zod: login, register, refresh
│   │   └── users.schema.ts         ← Validaciones Zod: CRUD usuarios + roles/permisos
│   │
│   ├── lib/
│   │   ├── prisma.ts               ← Instancia Prisma singleton
│   │   └── jwt.ts                  ← Helpers: signToken, verifyToken, hashToken
│   │
│   └── prisma/
│       └── schema.prisma           ← Modelos Prisma (mapeados a tablas Spatie)
│
├── dist/                           ← Compilado (generado por npm run build)
│   ├── index.js
│   ├── app.js
│   ├── routes/
│   ├── controllers/
│   ├── services/
│   ├── middleware/
│   ├── schemas/
│   ├── lib/
│   └── prisma/
│
├── node_modules/                   ← Dependencias (generado por npm install)
│
├── .env.example                    ← Plantilla de variables de entorno
├── .env                            ← Variables de entorno (local, gitignored)
├── .gitignore                      ← Archivos ignorados por git
├── .gcloudignore                   ← Archivos ignorados para Cloud Functions deploy
│
├── package.json                    ← Dependencias y scripts
├── tsconfig.json                   ← Configuración TypeScript
│
├── README.md                       ← Documentación principal
├── SETUP.md                        ← Guía de setup paso a paso
├── ESTRUCTURA.md                   ← Este archivo (estructura del proyecto)
│
├── docker-compose.yml              ← Docker Compose para PostgreSQL local (opcional)
│
├── test-endpoints.sh               ← Scripts de test para bash
├── test-endpoints.ps1              ← Scripts de test para PowerShell
│
└── prisma/
    └── schema.prisma               ← NOTA: Hay una copia en src/prisma/schema.prisma

```

## Descripción de archivos clave

### Configuración

| Archivo | Propósito |
|---------|-----------|
| `package.json` | Dependencias npm + scripts |
| `tsconfig.json` | Configuración compilador TypeScript |
| `.env.example` | Plantilla de variables (copiar a `.env`) |
| `.gitignore` | Archivos/carpetas excluidos de git |
| `.gcloudignore` | Archivos/carpetas excluidos del deploy GCF |

### Código fuente (`src/`)

| Carpeta | Propósito |
|---------|-----------|
| `index.ts` | Entry point (exporta `gestorVentasApi` para Cloud Functions) |
| `app.ts` | Configuración Express (middlewares, rutas, error handler) |
| `routes/` | Definición de endpoints (auth, usuarios) |
| `controllers/` | Handlers que procesan requests |
| `services/` | Lógica de negocio (auth, usuarios CRUD) |
| `middleware/` | Autenticación, autorización, validación plataforma |
| `schemas/` | Validaciones Zod para entrada de datos |
| `lib/` | Utilidades (Prisma, JWT) |
| `prisma/` | Schema Prisma (modelos mapeados a tablas PostgreSQL) |

### Compilado (`dist/`)

Generado por `npm run build`. Espejo de `src/` en JavaScript compilado.

### Testing

| Archivo | Propósito |
|---------|-----------|
| `test-endpoints.sh` | Suite de pruebas bash (Linux/macOS) |
| `test-endpoints.ps1` | Suite de pruebas PowerShell (Windows) |

### Documentación

| Archivo | Propósito |
|---------|-----------|
| `README.md` | Documentación completa (stack, instalación, endpoints, deploy) |
| `SETUP.md` | Guía paso a paso de configuración inicial |
| `ESTRUCTURA.md` | Este archivo (descripción del proyecto) |

## Flujo de datos

```
Request HTTP
   ↓
app.ts (middleware global: cors, json, urlencoded)
   ↓
routes/* (ej: POST /auth/login)
   ↓
middleware/* (authenticate, authorize, platform)
   ↓
controllers/* (parsea validaciones Zod, delega a services)
   ↓
services/* (lógica de negocio, queries Prisma)
   ↓
prisma/schema.prisma → PostgreSQL (Railway)
   ↓
Response JSON
```

## Ejemplo: Flow de Login

```
1. POST /auth/login
   ├── LoginSchema.parse(req.body)        ← Zod valida input
   ├── authService.login()                ← Service executa lógica
   │   ├── findUserByEmailOrUsername()    ← Busca en DB
   │   ├── bcryptjs.compare()             ← Verifica contraseña
   │   ├── deleteMany() tokens previos    ← Revoca anteriores
   │   ├── signToken() JWT                ← Genera token
   │   ├── hashToken() SHA256             ← Hash para DB
   │   ├── create() en personal_access_tokens
   │   └── return token + user + roles    ← Respuesta
   └── Response 200 + JSON
```

## Ejemplo: Flow de GET /usuarios (protegido)

```
1. GET /usuarios?page=1&limit=10
   ├── authenticate middleware
   │   ├── Extrae Bearer token
   │   ├── hashToken() para buscar en DB
   │   ├── verifyToken() JWT
   │   ├── Carga usuario en req.user
   │   └── next()
   ├── authorize('usuarios.index') middleware
   │   ├── Busca permiso directo o vía roles
   │   ├── Si existe: next()
   │   └── Si no: 403 Forbidden
   ├── usersController.listUsers()
   │   ├── PaginationSchema.parse()       ← Valida query params
   │   ├── usersService.listUsers()       ← Llama servicio
   │   │   ├── Arma WHERE con búsqueda
   │   │   ├── findMany() + count()
   │   │   └── return {data, pagination}
   │   └── Response 200 + JSON
```

## Tablas Prisma (mapeadas a Spatie)

```
User
├── id (PK)
├── empresa_id (FK opcional)
├── name
├── usernick (UNIQUE)
├── email (UNIQUE)
├── password
├── activo
├── can_access_web
├── can_access_mobile
├── created_at
└── updated_at

PersonalAccessToken (tabla Sanctum reutilizada)
├── id (PK)
├── tokenable_type
├── tokenable_id (FK user)
├── token (UNIQUE, SHA256)
├── abilities
├── last_used_at
├── expires_at
├── created_at
└── updated_at

Role
├── id (PK)
├── name (UNIQUE)
├── guard_name
├── description
├── display_order
├── is_base
├── created_at
└── updated_at

Permission
├── id (PK)
├── name (UNIQUE)
├── guard_name
├── description
├── display_order
├── created_at
└── updated_at

ModelHasRole (junction)
├── role_id (FK Role)
├── model_type (discriminator: "App\\Models\\User")
├── model_id (FK User)

ModelHasPermission (junction)
├── permission_id (FK Permission)
├── model_type (discriminator: "App\\Models\\User")
├── model_id (FK User)

RoleHasPermission (junction)
├── permission_id (FK Permission)
├── role_id (FK Role)
```

## Scripts disponibles

```bash
npm run build              # Compila TypeScript → dist/
npm run dev               # Inicia dev server con ts-node
npm run start             # Inicia servidor desde dist/ (prod)
npm run prisma:generate   # Genera cliente Prisma
npm run prisma:push       # Sincroniza schema.prisma con BD
npm run prisma:studio     # Abre Prisma Studio (http://localhost:5555)
npm run prisma:migrate    # Crea migración (si usas migraciones)
npm run deploy            # Deploy a Google Cloud Functions
```

## Endpoints implementados

### Auth (`/auth`)
- `POST /auth/login` — Login público
- `GET /auth/user` — Obtener usuario (auth requerida)
- `POST /auth/logout` — Logout (auth requerida)
- `POST /auth/refresh` — Renovar JWT (auth requerida)

### Usuarios (`/usuarios`)
- `GET /usuarios` — Listar (auth + permiso `usuarios.index`)
- `POST /usuarios` — Crear (auth + permiso `usuarios.create`)
- `GET /usuarios/:id` — Ver (auth + permiso `usuarios.show`)
- `PUT /usuarios/:id` — Actualizar (auth + permiso `usuarios.edit`)
- `DELETE /usuarios/:id` — Eliminar (auth + permiso `usuarios.delete`)
- `PATCH /usuarios/:id/toggle-status` — Toggle activo (auth + permiso `usuarios.toggle-status`)
- `POST /usuarios/:id/assign-role` — Asignar rol (auth + permiso `usuarios.manage-roles`)
- `DELETE /usuarios/:id/remove-role` — Quitar rol (auth + permiso `usuarios.manage-roles`)
- `POST /usuarios/:id/assign-permission` — Asignar permiso (auth + permiso `usuarios.manage-permissions`)
- `DELETE /usuarios/:id/remove-permission` — Quitar permiso (auth + permiso `usuarios.manage-permissions`)
- `GET /usuarios/admin/roles` — Listar roles (auth + permiso `permissions.index`)
- `GET /usuarios/admin/permissions` — Listar permisos (auth + permiso `permissions.index`)

## Variables de entorno

```env
DATABASE_URL              # PostgreSQL connection string (Railway)
JWT_SECRET               # Secret para firmar JWT (mín 32 chars)
JWT_EXPIRES_IN           # Expiración JWT (ej: 24h)
PORT                     # Puerto (default: 8080)
NODE_ENV                 # Ambiente (development/production)
```

## Deploy a Cloud Functions

```bash
# Compilar
npm run build

# Deploy
gcloud functions deploy gestorVentas-api \
  --gen2 \
  --runtime=nodejs20 \
  --region=us-central1 \
  --trigger-http \
  --allow-unauthenticated \
  --entry-point=gestorVentasApi \
  --set-env-vars DATABASE_URL="...",JWT_SECRET="..."
```

URL: `https://us-central1-PROJECT_ID.cloudfunctions.net/gestorVentas-api`

---

**Generado**: Plan implementation del backend serverless gestorVentas
**Stack**: Node.js 20, TypeScript, Express, Prisma, PostgreSQL, Google Cloud Functions Gen2
