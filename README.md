# Gestor de Ventas API

API REST para gestión de ventas con soporte multi-tenant (por empresa).

## Stack

- **Node.js** + **TypeScript**
- **Express.js**
- **Prisma** (ORM) + **PostgreSQL**
- **JWT** (autenticación)
- **Zod** (validación)

## Instalación

```bash
npm install
npx prisma generate
npm run dev
```

Servidor en `http://localhost:9090` (ver `PORT` en `.env`).

---

## 📦 Formato de respuesta

**Todas** las rutas de la API (éxito y error, incluyendo 401/404/500 y el 404 de ruta inexistente) responden con el mismo envoltorio:

**Éxito**
```json
{
  "success": true,
  "data": { "...": "recurso, array, o null" },
  "message": "opcional — solo en acciones sin recurso que devolver (eliminar, anular, logout, asignar rol...)"
}
```

**Error**
```json
{
  "success": false,
  "error": {
    "message": "Descripción del error",
    "details": [ "opcional — solo en errores de validación (Zod), array de issues" ]
  }
}
```

Status codes usados de forma consistente en todos los módulos:

| Código | Significado |
|---|---|
| 200 / 201 | Éxito (201 solo en creación) |
| 400 | Validación o error de negocio |
| 401 | No autenticado (falta token, token inválido/expirado, usuario inactivo) |
| 403 | Autenticado pero sin acceso (recurso de otra empresa, permiso faltante) |
| 404 | Recurso no encontrado |
| 409 | Conflicto (nombre duplicado, ya anulado, nombre ambiguo al buscar por `name`) |
| 500 | Error interno |

Los ejemplos de este documento muestran solo el contenido de `data` por brevedad — recuerda que en la respuesta real viene envuelto en `{ "success": true, "data": ... }`.

---

## 🔑 Autenticación

Header requerido en todas las rutas excepto `POST /auth/login`:
```
Authorization: Bearer <TOKEN>
```
Los datos del usuario autenticado (`empresa_id`, roles, permisos) se cargan en `req.user` vía el middleware `authenticate`. La mayoría de los recursos (clientes, proveedores, productos, compras, ventas, stock) están **filtrados automáticamente por `empresa_id`** — un usuario nunca ve ni modifica datos de otra empresa (403 si lo intenta).

| Ruta | Método | Descripción |
|---|---|---|
| `/auth/login` | POST | Login por `email_or_username` + `password` |
| `/auth/logout` | POST | Revoca el token actual |
| `/auth/user` | GET | Usuario autenticado + roles + permisos |
| `/auth/refresh` | POST | Renueva el JWT |

**POST `/auth/login`**
```json
// Request
{ "email_or_username": "admin@test.com", "password": "Admin123!" }

// Response .data
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": { "id": 1, "name": "Admin User", "email": "admin@test.com", "usernick": "admin", "empresa_id": 1, "activo": true },
  "roles": ["admin"],
  "permisos": ["usuarios.index", "usuarios.create", "..."]
}
```

---

## 🏢 Empresas (`/companies`)

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/companies` | Listar empresas activas (incluye usuarios) |
| POST | `/companies` | Crear empresa |
| GET | `/companies/buscar?q=texto` | Buscar por nombre (parcial) |
| PATCH | `/companies/actualizar` | Actualizar identificando por `id` o `name` |
| GET | `/companies/:id` | Obtener por id (incluye usuarios) |
| PUT | `/companies/:id` | Actualizar por id |
| DELETE | `/companies/:id` | Eliminar (falla si tiene usuarios asociados) |
| PATCH | `/companies/:id/toggle-active` | Activar/desactivar |

Campos: `name` (requerido), `email?`, `phone?`, `address?`, `city?`, `active?` (solo en update, default `true` al crear).

**PATCH `/companies/actualizar`**
```json
{ "id": 3, "data": { "phone": "0414..." } }
// o identificando por nombre:
{ "name": "Acme Corp", "data": { "city": "Caracas" } }
```
409 si hay más de una empresa con ese `name` (pide especificar `id`).

---

## 👥 Usuarios (`/usuarios`)

Requiere `authenticate` + permiso específico (`authorize('usuarios.xxx')`).

| Método | Ruta | Permiso |
|---|---|---|
| GET | `/usuarios` | `usuarios.index` (paginado: `?page&limit&search`) |
| POST | `/usuarios` | `usuarios.create` |
| GET | `/usuarios/:id` | `usuarios.show` |
| PUT | `/usuarios/:id` | `usuarios.edit` |
| DELETE | `/usuarios/:id` | `usuarios.delete` |
| PATCH | `/usuarios/:id/toggle-status` | `usuarios.toggle-status` |
| POST | `/usuarios/:id/assign-role` | `usuarios.manage-roles` |
| DELETE | `/usuarios/:id/remove-role` | `usuarios.manage-roles` |
| POST | `/usuarios/:id/assign-permission` | `usuarios.manage-permissions` |
| DELETE | `/usuarios/:id/remove-permission` | `usuarios.manage-permissions` |
| GET | `/usuarios/admin/roles` | `permissions.index` |
| GET | `/usuarios/admin/permissions` | `permissions.index` |

Campos crear: `name`, `usernick` (min 3), `password` (min 6), `email?`, `empresa_id?`, `can_access_web?` (default `true`), `can_access_mobile?` (default `true`).

---

## 📋 Clientes (`/clientes`)

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/clientes` | Listar de la empresa |
| GET | `/clientes/buscar?q=texto` | Buscar por nombre o cédula/RIF |
| POST | `/clientes` | Crear |
| PATCH | `/clientes/actualizar` | Actualizar identificando por `id`, `ci` o `name` |
| GET | `/clientes/:id` | Obtener por id |
| PUT | `/clientes/:id` | Actualizar por id |
| DELETE | `/clientes/:id` | Eliminar |

Campos: `name` (requerido), `ci?` (único por empresa, se normaliza a mayúsculas), `phone?`.

**PATCH `/clientes/actualizar`**
```json
{ "ci": "28456789", "data": { "phone": "0412..." } }
```

---

## 🏪 Proveedores (`/proveedores`)

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/proveedores` | Listar de la empresa |
| GET | `/proveedores/buscar?q=texto` | Buscar por nombre |
| POST | `/proveedores` | Crear |
| PATCH | `/proveedores/actualizar` | Actualizar identificando por `id` o `name` |
| GET | `/proveedores/:id` | Obtener por id |
| PUT | `/proveedores/:id` | Actualizar por id |
| DELETE | `/proveedores/:id` | Eliminar |

Campos: `name` (requerido), `email?`, `phone?`, `address?`, `city?`.

---

## 📦 Productos (`/productos`)

Sin relación a categorías (se eliminó ese modelo). Un producto puede estar asociado a varias empresas (tabla intermedia `ProductCompany`); al crear se asocia automáticamente a la empresa del usuario.

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/productos` | Listar de la empresa |
| GET | `/productos/buscar?q=texto` | Buscar por nombre |
| POST | `/productos` | Crear |
| PATCH | `/productos/actualizar` | Actualizar identificando por `id` o `name` |
| GET | `/productos/:id` | Obtener por id |
| PUT | `/productos/:id` | Actualizar por id |
| DELETE | `/productos/:id` | Eliminar (borra el producto solo si ya no queda asociado a ninguna empresa) |
| PATCH | `/productos/:id/stock` | Ajustar stock (ver abajo) |

Campos crear (acepta alias en español para uso desde agentes/IA): `name` / `nombre` (uno requerido), `codigo?` (se autogenera si falta, formato `PRD-xxxxx-XXX`), `codigo_barra?`, `precio_compra?` (default 0), `precio_venta?` / `precio?` (default 0).

**PATCH `/productos/:id/stock`** — `:id` acepta el ID numérico **o el nombre del producto** (búsqueda difusa).
```json
{ "quantity": 5, "type": "increment" } // "increment" | "decrement" | "set"
```

---

## 🏭 Inventario (`/inventario`)

Módulo de almacenes, stock y movimientos (separado de compras/ventas). Actualmente el flujo de compras/ventas/ajustes solo opera sobre un almacén único (**"Almacén Principal"**, se autocrea la primera vez que se necesita).

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/inventario/almacenes` | Listar almacenes (con su stock) |
| POST | `/inventario/almacenes` | Crear almacén |
| GET | `/inventario/almacenes/:id` | Obtener por id |
| PUT | `/inventario/almacenes/:id` | Actualizar |
| DELETE | `/inventario/almacenes/:id` | Eliminar (falla si tiene stock o movimientos asociados) |
| PUT | `/inventario/stock` | Establecer stock de un producto (por `id` o `name`) en el almacén único |
| GET | `/inventario/stock/almacen/:warehouseId` | Stock de un almacén |
| GET | `/inventario/stock/empresa` | Stock de todos los productos de tu empresa |
| GET | `/inventario/movimientos/almacen/:warehouseId` | Historial de movimientos de un almacén |
| GET | `/inventario/movimientos/producto/:productId` | Historial de movimientos de un producto |

`ProductMovement.type`: `entrada` (compra), `salida` (venta), `ajuste` (manual vía `/productos/:id/stock` o `/inventario/stock`), `anulacion` (reversión al anular una compra/venta).

**PUT `/inventario/stock`**
```json
{ "product_name": "Laptop", "quantity": 15 }
```

---

## 🛒 Compras (`/compras`)

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/compras` | Listar de la empresa |
| POST | `/compras` | Crear (incrementa stock automáticamente) |
| GET | `/compras/buscar` | Buscar (ver query abajo) |
| GET | `/compras/:id` | Obtener por id |
| PATCH | `/compras/:id/anular` | Anular (revierte el stock ingresado) |

`GET /compras/buscar` — query params, **al menos uno requerido**: `purchase_number`, `supplier_id`, `supplier_name`, `date_from`, `date_to` (ISO datetime), `status` (`APROBADO`|`ANULADO`).

**POST `/compras`**
```json
{
  "supplier_id": 1,               // o supplier_name
  "warehouse_id": 1,              // opcional, usa el almacén por defecto
  "purchase_number": "COM-001",   // opcional
  "purchase_date": "2026-07-09T00:00:00.000Z", // opcional, default = ahora
  "observations": "texto",        // opcional
  "items": [
    { "product_id": 1, "quantity": 10, "unit_price": 500 } // product_id o product_name; unit_price opcional (usa precio_compra)
  ]
}
```

**Ciclo de vida**: toda compra nace con `status: "APROBADO"`. `PATCH /compras/:id/anular` la marca `ANULADO`, decrementa el stock de cada item (registrando un `ProductMovement` tipo `anulacion`) y devuelve `409` si ya estaba anulada. **No existe `DELETE`** — las compras son inmutables, solo se anulan.

---

## 💳 Ventas (`/ventas`)

Simétrico a compras.

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/ventas` | Listar de la empresa |
| POST | `/ventas` | Crear (descuenta stock, valida disponibilidad) |
| GET | `/ventas/buscar` | Buscar (ver query abajo) |
| GET | `/ventas/:id` | Obtener por id |
| PATCH | `/ventas/:id/anular` | Anular (repone el stock descontado) |

`GET /ventas/buscar` — query params, **al menos uno requerido**: `sale_number`, `client_id`, `client_name`, `date_from`, `date_to`, `status` (`APROBADO`|`ANULADO`).

**POST `/ventas`**
```json
{
  "client_id": 1,                 // o client_name
  "sale_number": "VEN-001",       // opcional
  "sale_date": "2026-07-09T00:00:00.000Z", // opcional
  "observations": "texto",        // opcional
  "items": [
    { "product_id": 1, "quantity": 2, "unit_price": 750 } // product_id o product_name; unit_price opcional (usa precio_venta)
  ]
}
```
Rechaza con `400` si el stock disponible es menor a la cantidad solicitada. Mismo ciclo `APROBADO`/`ANULADO` que compras; `PATCH /ventas/:id/anular` repone el stock (movimiento `anulacion`) y da `409` si ya estaba anulada.

---

## 🔍 Búsqueda difusa por nombre (proveedores, productos, clientes)

En `POST /compras` y `POST /ventas`, cada item de `items[]` y el proveedor/cliente aceptan `..._name` en vez de `..._id`. La resolución intenta, en orden: coincidencia parcial (`contains`, insensible a mayúsculas) y luego coincidencia por palabras parciales. Si no encuentra nada, responde `400` con el nombre buscado.

---

## 📁 Estructura del proyecto

```
src/
├── controllers/    # Maneja req/res, valida con Zod, llama al service
├── services/       # Lógica de negocio y acceso a datos (Prisma)
├── schemas/        # Esquemas Zod (create/update/search/identifier por entidad)
├── routes/         # Definición de rutas Express
├── middleware/      # authenticate, authorize, platform, tenant, logging
├── lib/            # jwt, prisma, http (envoltorio de respuesta)
├── prisma/         # schema.prisma + migraciones
├── app.ts          # Configuración de Express (monta todas las rutas)
├── index.ts        # Entry point
└── seed.ts         # Datos iniciales de prueba
```

---

## 🚀 Setup rápido

```bash
npm install
npx prisma generate
npx prisma migrate deploy   # aplica migraciones pendientes
npm run seed                # usuarios/datos de prueba (admin@test.com / Admin123!)
npm run dev
```

---

## 📝 Notas

- Token almacenado en `personal_access_tokens`; validez 24h.
- Sistema de roles/permisos en memoria sobre el usuario autenticado (`req.user.roles`, `req.user.permisos`).
- Multi-tenant: cada usuario pertenece a una `empresa_id`; casi todos los recursos filtran por ella automáticamente.
- Control de acceso por plataforma: `can_access_web`, `can_access_mobile` (ver middleware `platformCheck`).
- **Productos**: relación muchos-a-muchos con empresas vía `ProductCompany`. Ya **no** tienen categoría.
- **Precios y montos**: almacenados como `Decimal` en Postgres.
- **Inventario**: actualmente diseñado para un único almacén ("Almacén Principal"); el modelo soporta múltiples almacenes pero el flujo de compras/ventas/ajustes no pide `warehouse_id` salvo que se lo pases explícitamente en `POST /compras`.
- **Compras y ventas son inmutables**: no se editan ni se borran, solo se anulan (`status: APROBADO → ANULADO`), lo que revierte el stock y deja rastro completo en `ProductMovement`.
