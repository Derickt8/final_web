# FrescoHoy

Plataforma web transaccional para la gestión de **inventario perecedero bajo el principio FEFO** (*First Expired, First Out*) y **rescate dinámico anti-merma** mediante reglas configurables de descuento y punto de venta (POS) con simulación previa.

---

## Tabla de contenidos

- [Arquitectura del repositorio](#arquitectura-del-repositorio)
- [Stack tecnológico](#stack-tecnológico)
- [Modelo de datos](#modelo-de-datos)
- [Funcionalidades principales](#funcionalidades-principales)
- [Requisitos previos](#requisitos-previos)
- [Configuración y puesta en marcha](#configuración-y-puesta-en-marcha)
- [Variables de entorno del backend](#variables-de-entorno-del-backend)
- [Credenciales y datos de prueba (Seed)](#credenciales-y-datos-de-prueba-seed)
- [Módulos y rutas](#módulos-y-rutas)
- [Scripts disponibles](#scripts-disponibles)

---

## Arquitectura del repositorio

```text
derick_final/
├── docker-compose.yml               # Base de datos PostgreSQL 18
├── service-frescohoy-inventory/     # Backend API REST (NestJS + TypeORM)
│   ├── scripts/                     # Validación de Node y creación de esquema
│   └── src/
│       ├── common/                  # DTOs compartidos, filtros HTTP e interceptores
│       ├── config/                  # Configuración de entorno y DataSource TypeORM
│       ├── database/migrations/     # Migración inicial (9 tablas)
│       ├── modules/                 # Auth, Users, Categories, Units, PaymentMethods,
│       │                            # Products, Inventory, DiscountRules, Sales
│       └── seed/                    # Seeder de datos iniciales
└── frontend-frescohoy/              # Frontend Web & POS (Angular 21 + SSR + Tailwind)
    ├── public/                      # Fuentes, logos y recursos estáticos
    └── src/
        ├── app/core/                # Auth, guards, interceptores, servicios y tipos
        ├── app/domains/             # Vistas por dominio (Admin layout, Auth, Catálogos,
        │                            # Inventario, Reglas, Ventas/POS, Usuarios)
        └── custom-components/       # Componentes UI reutilizables
```

---

## Stack tecnológico

| Capa | Tecnologías principales |
| --- | --- |
| **Base de datos** | PostgreSQL 18 (`docker-compose.yml`), esquema `inventory`, extensión `uuid-ossp` |
| **Backend** | Node.js `22.x`, NestJS `11`, TypeORM `0.3`, JWT (`@nestjs/jwt`), `bcryptjs`, `class-validator`, `bignumber.js`, Swagger (`@nestjs/swagger`) |
| **Frontend** | Angular `21` (Standalone, Signals, Signal Forms, `@angular/ssr`), Angular Material `21`, Tailwind CSS `4`, ApexCharts, SweetAlert2, `ngx-spinner`, Vitest |

---

## Modelo de datos

La migración inicial ([`1790000000000-CreateInitialSchema.ts`](service-frescohoy-inventory/src/database/migrations/1790000000000-CreateInitialSchema.ts)) define **9 tablas** dentro del esquema `inventory`:

1. `user`: Usuarios del sistema con rol `ADMIN` o `CUSTOMER`, correo único y hash de contraseña.
2. `category`: Categorías de productos (`Lácteos`, `Limpieza`, `Bebidas`, etc.).
3. `unit`: Unidades o presentaciones de empaque (`Individual`, `Caja`, `Pack`, etc.).
4. `payment_method`: Métodos de pago habilitados (`Efectivo`, `Tarjeta`, `Transferencia`, etc.).
5. `product`: Catálogo maestro con precio (`> 0`), indicador `is_perishable`, categoría y unidad.
6. `inventory`: Lotes de existencias por producto (`stock >= 0`) y `expiration_date` (obligatoria para productos perecibles).
7. `discount_rule`: Reglas de descuento porcentual (`0.01` a `100`) con filtros opcionales por categoría, unidad, método de pago, cantidad mínima (`min_quantity`) y días máximos para caducar (`max_days_to_expire`).
8. `sale`: Cabecera de ventas con totales (`subtotal`, `total_discount`, `total`), método de pago y usuario.
9. `sale_item`: Detalle por lote vendido con precio unitario, porcentaje y monto de descuento aplicado.

---

## Funcionalidades principales

- **Control de acceso con JWT y roles**:
  - Roles `ADMIN` (gestión completa de catálogos, inventario, reglas, ventas y usuarios) y `CUSTOMER` (registro público y acceso al módulo de ventas y simulador).
  - Guardias globales en backend (`JwtAuthGuard`, `RolesGuard`) y protección de rutas en frontend (`authGuard`, `guestGuard`, `roleGuard`).
- **Inventario FEFO y control de caducidad**:
  - Los lotes se listan ordenados por fecha de caducidad ascendente (`NULLS LAST`) y fecha de creación, calculando dinámicamente `daysToExpire`.
  - Se exige fecha de caducidad al registrar inventario de productos perecibles y se bloquea la venta de lotes vencidos (`daysToExpire <= 0`) o sin stock suficiente.
- **Motor de reglas de descuento anti-merma**:
  - Evalúa las reglas activas que coincidan con el contexto de cada ítem (método de pago, categoría, unidad, cantidad y días restantes para caducar) y aplica automáticamente la regla con mayor porcentaje de descuento.
- **Simulador y registro transaccional de ventas**:
  - Previsualización en tiempo real de subtotales, regla aplicada y descuentos sin afectar el stock (`POST /api/v1/sales/preview`).
  - Confirmación de venta en transacción ACID con bloqueo pesimista (`pessimistic_write`) sobre los lotes de inventario para evitar inconsistencias de stock (`POST /api/v1/sales`).

---

## Requisitos previos

- **Node.js `22.x`** y **npm `>= 10 < 11`** (el backend verifica explícitamente Node 22 mediante [`check-node.ts`](service-frescohoy-inventory/scripts/check-node.ts), definido en [`.nvmrc`](service-frescohoy-inventory/.nvmrc)).
- **Docker** y **Docker Compose** (o una instancia local de PostgreSQL 18).

---

## Configuración y puesta en marcha

### 1. Levantar la base de datos PostgreSQL

Desde la raíz del repositorio:

```bash
docker compose up -d
```

Esto inicia el contenedor `frescohoy-postgres` (PostgreSQL 18) en `localhost:5436` con el volumen persistente `frescohoy_pgdata`.

### 2. Iniciar el backend (`service-frescohoy-inventory`)

```bash
cd service-frescohoy-inventory
npm install
npm run start:dev:seed
```

El script `start:dev:seed` ejecuta automáticamente:
1. Validación de versión de Node.js (`check-node`).
2. Creación del esquema `inventory` y extensión `uuid-ossp` (`ensure-schema`).
3. Ejecución de migraciones TypeORM (`migration:run`).
4. Carga de datos iniciales si la base está vacía (`seed:run`).
5. Arranque del servidor NestJS en modo desarrollo (`--watch`).

Una vez iniciado:
- **API base**: `http://localhost:3110/api/v1`
- **Documentación Swagger**: `http://localhost:3110/api/docs`
- **Health check**: `GET http://localhost:3110/api/v1/health`

> Si el backend ya fue sembrado anteriormente, puedes usar `npm run start:dev` en ejecuciones posteriores.

### 3. Iniciar el frontend (`frontend-frescohoy`)

En otra terminal:

```bash
cd frontend-frescohoy
npm install
npm start
```

La aplicación estará disponible en:
- `http://localhost:4200` (por defecto con `npm start`), o
- `http://localhost:3873` (con `npm run start:frontend-administration`).

Los archivos de entorno del frontend (`src/environments/environment*.ts`) apuntan por defecto a `http://localhost:3110/api/v1`.

---

## Variables de entorno del backend

El backend lee su configuración desde `service-frescohoy-inventory/.env` (ver [`env.config.ts`](service-frescohoy-inventory/src/config/env.config.ts)), usando valores por defecto compatibles con el `docker-compose.yml` para desarrollo local:

| Variable | Valor por defecto en desarrollo | Descripción |
| --- | --- | --- |
| `API_PORT` | `3110` | Puerto de escucha del servidor NestJS |
| `API_TIMEOUT` | `120000` | Tiempo máximo de espera por petición (ms) |
| `APP_URL` | `http://localhost:4200` | URL base de la aplicación frontend |
| `CORS_ALLOWED_ORIGINS` | `["http://localhost:4200","http://localhost:3873","http://127.0.0.1:4200","http://127.0.0.1:3873","http://localhost:3110"]` | Lista JSON de orígenes permitidos por CORS |
| `SALT_PASSWORD` | `10` | Rondas de salt para hashing `bcryptjs` |
| `JWT_SECRET` | `dev-jwt-secret-frescohoy-2026` | Clave secreta para firmar tokens JWT |
| `EXPIRES_IN` | `28800` | Vigencia del token JWT en segundos (8 h) |
| `POSTGRES_HOST` | `localhost` | Host de PostgreSQL |
| `POSTGRES_PORT` | `5436` | Puerto de PostgreSQL |
| `POSTGRES_USERNAME` | `frescohoy_admin` | Usuario de base de datos |
| `POSTGRES_PASSWORD` | `frescohoy_secret_2026` | Contraseña de base de datos |
| `POSTGRES_DB` | `frescohoy_db` | Nombre de la base de datos |
| `POSTGRES_SCHEMA` | `inventory` | Esquema de PostgreSQL |

---

## Credenciales y datos de prueba (Seed)

El seeder ([`seed.service.ts`](service-frescohoy-inventory/src/seed/seed.service.ts)) crea las siguientes cuentas de prueba y un catálogo inicial de ejemplo:

| Rol | Correo | Contraseña | Ruta inicial |
| --- | --- | --- | --- |
| `ADMIN` | `admin@frescohoy.com` | `Admin123*` | `/inventory` |
| `CUSTOMER` | `cliente@frescohoy.com` | `Cliente123*` | `/sales` |

Datos iniciales sembrados:
- **3 categorías**: `Lácteos`, `Limpieza`, `Bebidas`.
- **3 unidades**: `Individual`, `Caja`, `Pack`.
- **3 métodos de pago**: `Efectivo`, `Tarjeta`, `Transferencia`.
- **4 productos** y **4 lotes de inventario** (incluyendo perecibles próximos a vencer y un no perecible).
- **5 reglas de descuento** (pago en efectivo `5%`, categoría limpieza `10%`, más de 3 cajas con tarjeta `10%`, caducidad `<= 3 días` `40%` y caducidad `<= 7 días` `20%`).

Para reiniciar y volver a sembrar todos los datos desde cero:

```bash
cd service-frescohoy-inventory
npm run seed:run -- --reset
```

---

## Módulos y rutas

### Endpoints principales de la API (`/api/v1`)

| Recurso | Rutas | Acceso |
| --- | --- | --- |
| **Health** | `GET /health` | Público |
| **Auth** | `POST /auth/login`, `POST /auth/register`, `GET /auth/me` | Público (`login`/`register`), JWT (`me`) |
| **Categories** | `GET`, `GET /:id`, `POST`, `PATCH /:id`, `PATCH /:id/status`, `DELETE /:id` | Lectura: `ADMIN`, `CUSTOMER` \| Escritura: `ADMIN` |
| **Units** | `GET`, `GET /:id`, `POST`, `PATCH /:id`, `PATCH /:id/status`, `DELETE /:id` | Lectura: `ADMIN`, `CUSTOMER` \| Escritura: `ADMIN` |
| **Payment Methods** | `GET`, `GET /:id`, `POST`, `PATCH /:id`, `PATCH /:id/status`, `DELETE /:id` | Lectura: `ADMIN`, `CUSTOMER` \| Escritura: `ADMIN` |
| **Products** | `GET`, `GET /:id`, `POST`, `PATCH /:id`, `PATCH /:id/status`, `DELETE /:id` | Lectura: `ADMIN`, `CUSTOMER` \| Escritura: `ADMIN` |
| **Inventory** | `GET`, `GET /:id`, `POST`, `PATCH /:id`, `DELETE /:id` | Lectura: `ADMIN`, `CUSTOMER` \| Escritura: `ADMIN` |
| **Discount Rules** | `GET`, `GET /:id`, `POST`, `PATCH /:id`, `PATCH /:id/status`, `DELETE /:id` | Lectura: `ADMIN`, `CUSTOMER` \| Escritura: `ADMIN` |
| **Sales** | `POST /preview`, `POST /`, `GET /`, `GET /:id` | `ADMIN`, `CUSTOMER` |
| **Users** | `GET`, `GET /:id`, `POST`, `PATCH /:id`, `PATCH /:id/status`, `DELETE /:id` | `ADMIN` |

### Rutas del frontend

| Ruta | Módulo | Roles permitidos |
| --- | --- | --- |
| `/auth/sign-in` | Inicio de sesión y registro | Público (invitados) |
| `/categories` | Gestión de categorías | `ADMIN` |
| `/units` | Gestión de unidades | `ADMIN` |
| `/payment-methods` | Gestión de métodos de pago | `ADMIN` |
| `/products` | Gestión de productos | `ADMIN` |
| `/inventory` | Inventario y control de caducidad FEFO | `ADMIN` |
| `/discount-rules` | Reglas de descuento anti-merma | `ADMIN` |
| `/sales` | Punto de venta, simulador y historial | `ADMIN`, `CUSTOMER` |
| `/users` | Gestión de usuarios | `ADMIN` |

---

## Scripts disponibles

### Backend (`service-frescohoy-inventory`)

| Script | Descripción |
| --- | --- |
| `npm run start:dev` | Verifica Node, corre migraciones e inicia NestJS en watch |
| `npm run start:dev:seed` | Igual que `start:dev`, ejecutando además el seeder |
| `npm run start:prod` | Corre migraciones y ejecuta el build de producción (`dist/src/main`) |
| `npm run build` | Compila el proyecto NestJS |
| `npm run migration:run` | Crea el esquema si no existe y ejecuta migraciones pendientes |
| `npm run migration:show` | Muestra el estado de las migraciones |
| `npm run migration:revert` | Revierte la última migración |
| `npm run seed:run` | Ejecuta el seeder (admite `-- --reset`) |
| `npm run lint` / `npm run format` | Análisis estático con ESLint y formateo con Prettier |

### Frontend (`frontend-frescohoy`)

| Script | Descripción |
| --- | --- |
| `npm start` | Levanta el servidor de desarrollo Angular en el puerto `4200` |
| `npm run start:frontend-administration` | Levanta el servidor de desarrollo Angular en el puerto `3873` |
| `npm run build` | Genera el build SSR de `frescohoy-admin` |
| `npm run watch` | Compila en modo desarrollo continuo (`--watch`) |
| `npm test` | Ejecuta las pruebas unitarias con Vitest (`ng test`) |
| `npm run lint` | Ejecuta el linter Angular ESLint (`ng lint`) |
