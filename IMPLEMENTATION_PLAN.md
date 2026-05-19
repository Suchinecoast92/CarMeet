# Plan de Implementación — CarMeet MX 🚗💨
> **Plataforma Integral para la Gestión, Organización e Interacción de Eventos Automotrices y la Comunidad Tuning.**

Este documento sirve como la guía definitiva de ingeniería y arquitectura del proyecto **CarMeet MX**. Ha sido diseñado para que cualquier programador pueda incorporarse al proyecto, comprender la base de datos, configurar su entorno de desarrollo local, interactuar con las APIs del backend y extender las interfaces premium del frontend.

---

## Índice
1. [Visión General del Sistema](#1-visión-general-del-sistema)
2. [Arquitectura del Proyecto](#2-arquitectura-del-proyecto)
3. [Pila Tecnológica (Tech Stack)](#3-pila-tecnológica-tech-stack)
4. [Estructura de Directorios](#4-estructura-de-directorios)
5. [Modelo y Diseño de la Base de Datos](#5-modelo-y-diseño-de-la-base-de-datos)
6. [Flujo de Autenticación y Control de Accesos (RBAC)](#6-flujo-de-autenticación-y-control-de-accesos-rbac)
7. [Documentación detallada de la API REST (Backend)](#7-documentación-detallada-de-la-api-rest-backend)
8. [Consumo de la API y Estado en el Frontend](#8-consumo-de-la-api-y-estado-en-el-frontend)
9. [Guía de Diseño Visual, UX y Estilos Premium](#9-guía-de-diseño-visual-ux-y-estilos-premium)
10. [Instrucciones de Instalación y Despliegue Local](#10-instrucciones-de-instalación-y-despliegue-local)
11. [Fases Futuras y Hoja de Ruta](#11-fases-futuras-y-hoja-de-ruta)

---

## 1. Visión General del Sistema
**CarMeet MX** es una aplicación web SPA (Single Page Application) que conecta a organizadores de eventos, personal de staff, patrocinadores (tiendas tuning) y entusiastas automotrices (participantes).

La aplicación permite a los amantes de los autos:
* Registrar sus propios vehículos con especificaciones detalladas y fotos de modificaciones.
* Descubrir car meets y exposiciones locales.
* Registrarse para asistir a los eventos con un cupo limitado controlado.
* Recibir un ticket único con código QR dinámico para acceso rápido.
* Facilitar a los organizadores la validación del acceso a través de una interfaz de escaneo QR en tiempo real para el Staff asignado al evento.
* Dar visibilidad a las tiendas Tuning de patrocinadores locales y marcas aliadas.

---

## 2. Arquitectura del Proyecto
El proyecto adopta un modelo desacoplado **Frontend SPA / Backend REST API**:

```mermaid
graph TD
    A[React SPA Frontend] -- HTTP / JSON + JWT Bearer Token --> B[Vanilla PHP REST API]
    B -- PDO Connection --> C[(MySQL Database)]
    A -- Lee QR físico --> D[Staff Scanner UI]
    D -- Valida QR en tiempo real --> B
```

* **Frontend**: Compilado con Vite, es una aplicación React SPA responsiva optimizada para móviles (ya que la mayoría de los usuarios escanean y navegan desde su teléfono en los eventos).
* **Backend**: Una API REST en PHP Vanilla extremadamente ligera. No depende de frameworks pesados, lo que garantiza tiempos de respuesta del servidor en milisegundos (< 50ms) y facilidad de despliegue en servidores compartidos o WAMP/XAMPP locales.
* **Seguridad**: Autenticación sin estado (Stateless) mediante JSON Web Tokens (JWT) generados y firmados por el backend.

---

## 3. Pila Tecnológica (Tech Stack)

### Backend
* **Lenguaje:** PHP 8.x (Vanilla)
* **Acceso a Datos:** PDO (PHP Data Objects) con consultas preparadas (protección contra inyecciones SQL).
* **Autenticación:** JWT (JSON Web Tokens) estructurados con firma criptográfica simétrica HMAC SHA-256.
* **Servidor Web:** Apache (con directivas de redirección `.htaccess` para simular enrutamiento dinámico).

### Base de Datos
* **Motor:** MySQL 8.0 / MariaDB 10.4
* **Codificación:** `utf8mb4_unicode_ci` (soporte completo de Emojis y caracteres latinos).

### Frontend
* **Core:** React 18 (Vite)
* **Enrutamiento:** React Router DOM v6 (con enrutamiento declarativo y rutas privadas).
* **Gestor de Estado:** Zustand (para el almacenamiento global y persistencia automática del perfil de usuario y JWT en localStorage).
* **Estilos:** Vanilla CSS moderno apoyado en variables personalizadas, Glassmorphism, y Flexbox/Grid responsivos.
* **Alertas y Toasts:** React Hot Toast para notificaciones emergentes rápidas y fluidas.

---

## 4. Estructura de Directorios

El repositorio se organiza de la siguiente manera:

```text
carMeet/
├── backend/                  # Código fuente del Backend (PHP)
│   ├── config/               # Configuraciones del sistema
│   │   ├── cors.php          # Políticas de CORS para desarrollo y producción
│   │   └── database.php      # Conexión PDO y constantes criptográficas del JWT
│   ├── middleware/           # Filtros de peticiones HTTP
│   │   └── auth.php          # Verificador de firmas JWT y validación de roles
│   ├── routes/               # Endpoints REST independientes por recurso
│   │   ├── auth.php          # Autenticación, registro y datos de sesión
│   │   ├── cars.php          # Operaciones CRUD para los autos de los usuarios
│   │   ├── checkins.php      # Lógica de escaneo y auditoría de asistencia
│   │   ├── events.php        # CRUD de eventos, lista de registrados y sponsors
│   │   ├── participants.php  # Registro a eventos y verificación de QR
│   │   ├── shops.php         # Gestión de tiendas tuning
│   │   └── users.php         # Gestión de perfiles, roles y moderación de usuarios
│   ├── .htaccess             # Redirección de URLs virtuales hacia index.php
│   └── index.php             # Enrutador principal de la API REST (Gateway)
│
├── database/                 # Recursos de base de datos
│   ├── schema.sql            # Estructura de tablas, relaciones y llaves foráneas
│   └── seeds.sql             # Set de datos de prueba preconfigurado (passwords: password123)
│
└── frontend/                 # Código fuente del Frontend (React + Vite)
    ├── public/               # Recursos estáticos globales
    ├── src/
    │   ├── assets/           # Imágenes y logos
    │   ├── components/       # Componentes reutilizables agrupados por contexto
    │   │   ├── cars/         # Formulario de registro y tarjetas de vehículos
    │   │   ├── events/       # Listas y tarjetas de eventos en el feed
    │   │   ├── layout/       # Navbar interactiva y Footer responsivo
    │   │   ├── qr/           # Generador de códigos QR dinámicos para tickets
    │   │   └── ui/           # Botones, inputs y modales modulares estilizados
    │   ├── hooks/            # Hooks de React personalizados
    │   ├── pages/            # Páginas de nivel de ruta
    │   │   ├── dashboard/    # Paneles especializados por rol
    │   │   │   ├── Admin.jsx         # Moderación, usuarios y roles del sistema
    │   │   │   ├── Organizer.jsx     # Gestión de eventos, creación, sponsors y staff
    │   │   │   ├── Participant.jsx   # Mis eventos, mis carros, notificaciones y perfil
    │   │   │   └── Staff.jsx         # Escáner de QR y lista de asistencia
    │   │   ├── EventDetail.jsx       # Detalle de car meet, participantes inscritos y sponsors
    │   │   ├── Home.jsx              # Landing page y feed público de eventos futuros
    │   │   ├── Login.jsx             # Acceso de usuarios
    │   │   └── Register.jsx          # Registro de nuevos entusiastas
    │   ├── services/
    │   │   └── api.js        # Cliente HTTP centralizado (fetch wrapper con JWT automático)
    │   ├── store/
    │   │   └── authStore.js  # Store Zustand para manejo del estado de sesión persistente
    │   ├── styles/
    │   │   └── global.css    # Paleta de colores, tema oscuro y efectos interactivos
    │   ├── App.jsx           # Árbol de enrutamiento y tostadora global
    │   └── main.jsx          # Punto de entrada de la aplicación de React
    ├── package.json          # Dependencias y scripts de ejecución
    └── vite.config.js        # Configuración del compilador de Vite
```

---

## 5. Modelo y Diseño de la Base de Datos
El esquema relacional de la base de datos `carmeet_mx` contiene las siguientes entidades clave:

```mermaid
erDiagram
    ROLES ||--o{ USERS : "posee"
    USERS ||--o{ CARS : "registra"
    USERS ||--o{ EVENTS : "organiza"
    USERS ||--o{ EVENT_STAFF : "es asignado"
    USERS ||--o{ CHECKINS : "escanea"
    EVENTS ||--o{ EVENT_PARTICIPANTS : "recibe"
    USERS ||--o{ EVENT_PARTICIPANTS : "asiste"
    CARS ||--o{ EVENT_PARTICIPANTS : "es llevado"
    EVENT_PARTICIPANTS ||--o| CHECKINS : "tiene"
    EVENTS ||--o{ EVENT_STAFF : "requiere"
    USERS ||--o{ SHOPS : "es dueño"
    EVENTS ||--o{ SPONSORS : "patrocinado por"
    SHOPS ||--o{ SPONSORS : "puede ser"
    USERS ||--o{ NOTIFICATIONS : "recibe"
```

### Diccionario de Tablas Principales

1. **`roles`**: Define los niveles de acceso dentro de la plataforma.
   * `id` (TINYINT, PK, Auto-increment)
   * `name` (VARCHAR(20), Unique): `'admin'`, `'organizer'`, `'staff'`, `'participant'`.
2. **`users`**: Almacena los perfiles de los entusiastas y administradores del motor.
   * `role_id` (TINYINT, FK -> `roles.id`, default 4 `participant`).
   * `name` (VARCHAR(100)), `email` (VARCHAR(150), Unique), `password_hash` (VARCHAR(255)).
   * *Campos de Redes y Perfil:* `avatar_url`, `club` (nombre del car club al que pertenece), `bio`, `state`, `city`, `instagram`, `tiktok`, `facebook`.
   * `is_active` (TINYINT(1), default 1).
3. **`cars`**: Vehículos añadidos por los entusiastas para exhibir e inscribir en carmeets.
   * `user_id` (INT, FK -> `users.id` ON DELETE CASCADE).
   * `make` (Marca), `model` (Modelo), `year` (Año), `category` (JDM, Euro, Muscle, Exotic, Classic, Stance, etc.).
   * `image_url` (Foto del vehículo), `modifications` (Texto listando modificaciones de motor, estética, etc.), `description`, `instagram` (del auto).
4. **`events`**: Exposiciones y reuniones organizadas.
   * `organizer_id` (INT, FK -> `users.id`).
   * `name`, `description`, `event_date`, `event_time`, `address`, `lat`, `lng`.
   * `banner_url`, `type` (ej. `'carmeet'`, `'exhibition'`, `'trackday'`), `max_capacity` (límite de vehículos en recinto).
   * `status` (ENUM: `'draft'`, `'published'`, `'cancelled'`, `'finished'`).
5. **`event_participants`**: Relación de registros de asistencia.
   * `event_id` (FK), `user_id` (FK), `car_id` (FK - coche con el que asistirá).
   * `qr_code` (VARCHAR(64), Unique - token que se convierte en código QR).
   * `status` (ENUM: `'registered'`, `'checked_in'`, `'no_show'`).
6. **`checkins`**: Auditoría del momento exacto del escaneo en puerta.
   * `participant_id` (FK -> `event_participants.id`).
   * `scanned_by` (FK -> `users.id` - ID del Staff o Admin que escaneó el QR).
   * `checkin_time` (TIMESTAMP).
7. **`shops`**: Tiendas de tuning, talleres o refaccionarias creadas por los usuarios para promocionarse.
   * `owner_id` (FK -> `users.id`).
   * `name`, `category` (performance, wraps, wheels, audio, etc.), `description`, `logo_url`, `website`, `instagram`.
8. **`sponsors`**: Patrocinadores que respaldan económicamente o con productos un evento específico.
   * `event_id` (FK -> `events.id`).
   * `shop_id` (FK -> `shops.id` opcional, permite vincular una tienda registrada).
   * `name`, `logo_url`, `website`.
9. **`notifications`**: Sistema interno de avisos.
   * `user_id` (FK -> `users.id` ON DELETE CASCADE).
   * `title`, `message`, `type` (info, success, warning), `is_read` (TINYINT(1), default 0).

---

## 6. Flujo de Autenticación y Control de Accesos (RBAC)
El control de acceso se basa en roles estructurados (Role-Based Access Control) con seguridad reforzada por JWT:

```text
[Cliente solicita ruta protegida] -> Envía Cabecera: Authorization: Bearer <TOKEN>
                                       ↓
                        [backend/middleware/auth.php]
                                       ↓
           ¿Firma JWT válida? NO ──> HTTP 401 (No autorizado)
                   YES
                                       ↓
           ¿Expiración vigente? NO ──> HTTP 401 (Sesión expirada)
                   YES
                                       ↓
        Extrae datos del payload: ID del Usuario, Nombre, Email, Rol
                                       ↓
     ¿Rol cumple requisito de ruta? NO ──> HTTP 403 (Acceso prohibido)
                   YES
                                       ↓
           [Ejecuta lógica del Endpoint en ruta]
```

### Roles y Permisos Definidos:
* **`participant` (Rol 4):**
  * Puede ver perfiles, autos de otros, y eventos.
  * Puede añadir/editar/eliminar sus propios vehículos.
  * Puede registrarse a carmeets (si hay cupo disponible).
  * Puede generar y ver su propio código QR de entrada.
* **`staff` (Rol 3):**
  * Todo lo del participante.
  * Permiso especial para validar e invocar el endpoint de verificación y registrar un `checkin` escaneando el código QR de un participante.
  * Ver el listado y estadísticas de asistencia de los eventos a los que fue asignado.
* **`organizer` (Rol 2):**
  * Todo lo del staff.
  * Puede crear eventos, subiendo imágenes y especificando detalles técnicos.
  * Puede editar/cancelar/finalizar sus propios eventos.
  * Puede registrar patrocinadores (`sponsors`) y asignar usuarios con rol `staff` a sus eventos.
  * Ver panel de métricas avanzado (asistencia, tipos de carros inscritos, etc.).
* **`admin` (Rol 1):**
  * Superusuario con acceso absoluto a todos los endpoints.
  * Puede ascender/descender de rol a cualquier usuario (ej. promover un participante a organizador).
  * Bloquear/Desbloquear cuentas de usuarios (`is_active = 0`).

---

## 7. Documentación detallada de la API REST (Backend)
El backend procesa las solicitudes a través de un enrutador central `backend/index.php`. Este archivo limpia la URI de la consulta y mapea al archivo de rutas correspondiente:

### Autenticación (`/auth`)
Ubicación del código: `backend/routes/auth.php`

* **`POST /auth/register`**
  * **Público.**
  * *Body:* `{"name": "...", "email": "...", "password": "..."}`
  * *Respuestas:*
    * `201 Created`: Devuelve el token firmado y el objeto del usuario creado: `{"token": "...", "user": {...}}`.
    * `422 Unprocessable Entity`: Falta algún campo, email no válido, o contraseña menor a 8 caracteres.
    * `409 Conflict`: El email ingresado ya existe en la base de datos.
* **`POST /auth/login`**
  * **Público.**
  * *Body:* `{"email": "...", "password": "..."}`
  * *Respuestas:*
    * `200 OK`: `{"token": "...", "user": {...}}` (elimina el hash de la contraseña antes de retornar).
    * `401 Unauthorized`: Credenciales inválidas o cuenta de usuario bloqueada (`is_active = 0`).
* **`GET /auth/me`**
  * **Protegido.** Requiere token JWT en cabecera.
  * *Respuestas:*
    * `200 OK`: Devuelve los datos frescos del usuario autenticado (ID, nombre, email, redes sociales, rol).

### Eventos (`/events`)
Ubicación del código: `backend/routes/events.php`

* **`GET /events`**
  * **Público.** Lista carmeets publicados con filtros.
  * *Query Params opcionales:*
    * `search`: busca por nombre del evento o dirección física (con comodines `%like%`).
    * `type`: filtra por tipo de evento (ej. `'carmeet'`).
    * `date_from`, `date_to`: rangos de fecha de eventos.
    * `upcoming=1`: devuelve solo eventos de hoy en adelante.
  * *Respuesta:* Lista de objetos de eventos incluyendo el nombre del organizador y el conteo total de carros inscritos.
* **`GET /events/{id}`**
  * **Público.** Detalle interactivo de un evento específico.
  * *Respuesta (200 OK):* Retorna la información completa del evento, una lista anidada de los `participants` registrados (con detalles de sus vehículos) y la lista de `sponsors` con sus marcas y logos.
* **`POST /events`**
  * **Protegido.** Requiere rol `organizer` o `admin`.
  * *Body:* `{"name": "...", "event_date": "...", "event_time": "...", "address": "...", "description": "...", "banner_url": "...", "max_capacity": 150, ...}`
  * *Respuesta:* `201 Created` con el ID del evento creado.
* **`PUT /events/{id}`**
  * **Protegido.** Requiere rol `organizer` o `admin`. El organizador debe ser el dueño del evento (o ser admin).
  * *Body:* Permite actualización parcial de cualquier campo del evento (incluido el `status`).
* **`DELETE /events/{id}`**
  * **Protegido.** Requiere ser organizador dueño o admin. No borra físicamente el evento, actualiza el `status` a `'cancelled'` para no romper la integridad referencial histórica.

### Autos (`/cars`)
Ubicación del código: `backend/routes/cars.php`

* **`GET /cars`**
  * **Protegido.** Si se pasa el query param `?user_id=X`, lista los vehículos de ese usuario. Si no se pasa, devuelve los vehículos del usuario autenticado.
* **`POST /cars`**
  * **Protegido.** Crea un vehículo nuevo asociado al usuario autenticado.
  * *Body:* `{"make": "...", "model": "...", "year": 2020, "category": "...", "image_url": "...", "modifications": "...", "description": "...", "instagram": "..."}`
* **`PUT /cars/{id}`**
  * **Protegido.** Actualiza especificaciones del auto. Valida que pertenezca al usuario que realiza la petición.
* **`DELETE /cars/{id}`**
  * **Protegido.** Elimina el auto (soft delete estableciendo `is_active = 0` para evitar huérfanos en eventos anteriores o hard delete si no tiene participación registrada).

### Participantes (`/participants`)
Ubicación del código: `backend/routes/participants.php`

* **`POST /participants/register`**
  * **Protegido.** Registra un usuario y su auto a un carmeet.
  * *Body:* `{"event_id": 12, "car_id": 5}`
  * *Reglas de validación:*
    * Verifica que el evento exista y esté activo (`published`).
    * Comprueba que la capacidad máxima del recinto no se haya superado.
    * Valida que el usuario no se encuentre registrado previamente.
    * Valida que el `car_id` pertenezca al usuario logueado.
  * *Respuesta:* `201 Created` con un hash único `qr_code` de 64 caracteres generado de manera segura mediante `random_bytes()`.
* **`GET /participants/my-events`**
  * **Protegido.** Devuelve el listado de eventos en los que el participante está registrado, incluyendo el estatus de su entrada (`registered`, `checked_in`, `no_show`) y los datos del coche con el que va a asistir.
* **`GET /participants/verify/{qr_code}`**
  * **Protegido.** Requiere rol `staff`, `organizer` o `admin`.
  * Busca el código QR en la base de datos y retorna todos los datos cruzados del participante: Nombre, Foto, Instagram, Detalles del coche, y Nombre del evento. Ideal para el escáner del staff.

### Check-ins (`/checkins`)
Ubicación del código: `backend/routes/checkins.php`

* **`POST /checkins`**
  * **Protegido.** Requiere rol `staff`, `organizer` o `admin`.
  * *Body:* `{"participant_id": 23, "notes": "..."}`
  * *Acciones del endpoint:*
    * Crea el registro de auditoría en la tabla `checkins` guardando quién lo escaneó.
    * Actualiza el estatus del registro en `event_participants` a `'checked_in'`.
    * Dispara una notificación automática interna al participante dándole la bienvenida oficial al carmeet.

### Tiendas Tuning (`/shops`)
Ubicación del código: `backend/routes/shops.php`

* **`GET /shops`**
  * **Público.** Retorna el directorio de tiendas tuning y servicios registrados.
* **`POST /shops`**
  * **Protegido.** Registra una nueva tienda (asociada al usuario autenticado).

---

## 8. Consumo de la API y Estado en el Frontend

### Cliente API Central (`frontend/src/services/api.js`)
Para evitar duplicación de código y simplificar las peticiones, se utiliza un wrapper ligero de `fetch`. Adjunta la cabecera `Authorization` automáticamente si existe un token en la sesión.

**Ejemplo de uso en componentes React:**
```javascript
import { api } from '../services/api';

// Obtener datos de un evento
try {
  const eventDetails = await api.events.get(id);
  console.log(eventDetails);
} catch (error) {
  console.error("Error cargando evento:", error.message);
}
```

### Gestor de Estado Zustand (`frontend/src/store/authStore.js`)
Zustand gestiona el estado de autenticación de forma reactiva y persiste automáticamente el JWT y los datos del usuario entre recargas del navegador usando el middleware `persist` conectado a `localStorage`.

**Características clave de `useAuthStore`:**
* `login(email, password)`: Envía la credencial, guarda el token y establece el estado `isAuthenticated: true`.
* `logout()`: Remueve el token del storage y resetea el perfil a `null`.
* `refreshUser()`: Consulta `/auth/me` para sincronizar los datos de perfil (ej. si cambió su foto o bio).
* `hasRole(roles)`: Método utilitario rápido para renderizado condicional de elementos de la interfaz.

---

## 9. Guía de Diseño Visual, UX y Estilos Premium
**CarMeet MX** no es un MVP ordinario. La interfaz ha sido diseñada para encantar a los amantes del automovilismo y el estilo de vida nocturno del tuning (inspirado en videojuegos de carreras como *Need for Speed* y ambientes de garage premium).

### Paleta de Colores (Diseño Oscuro Premium)
Definida en `frontend/src/styles/global.css`:

* **Fondo Principal (Background):** `#0E0E15` (Un gris extremadamente oscuro, casi negro, que da una sensación de misterio y sofisticación).
* **Fondo Secundario (Cards/Panels):** `#161622` (Gris oscuro texturizado, con bordes redondeados y sombra sutil).
* **Borde Premium Glassmorphic:** `rgba(255, 255, 255, 0.06)` (Líneas divisorias muy delgadas que separan las secciones simulando cristal).
* **Accento Neón Principal:** `#00F5D4` (Verde turquesa brillante / menta neón. Utilizado para elementos de acción primordial, botones activos, e insignias de asistencia).
* **Accento Neón Secundario:** `#FF007F` (Rosa neón intenso. Utilizado para resaltar categorías de vehículos modificados o alertas importantes).
* **Texto Primario:** `#F3F4F6` (Blanco apagado para evitar la fatiga visual).
* **Texto Secundario:** `#9CA3AF` (Gris medio para leyendas y subtítulos).

### Tipografía y Escala
* **Fuente Principal:** `Outfit` o `Inter` (importadas desde Google Fonts). Aportan legibilidad digital y un aspecto geométrico moderno.
* **Títulos:** Mayúsculas amplias con espaciado de letras (`letter-spacing`) para menús y secciones de estadísticas.

### Micro-animaciones e Interactividad
* **Hover de Botones:** Transición suave de 0.2s con un ligero brillo o escala (`transform: translateY(-2px)`).
* **Efectos en Cards:** Al pasar el cursor sobre la tarjeta de un evento o vehículo, se incrementa sutilmente el brillo de su imagen de fondo y el borde se ilumina con el tono de acento neón `#00F5D4`.
* **Carga progresiva:** Skeletors y transiciones de opacidad al renderizar componentes dinámicos.

---

## 10. Instrucciones de Instalación y Despliegue Local

### Requisitos Previos
* Servidor Local PHP + MySQL (WAMP, XAMPP, Laragon, MAMP o Docker).
* Node.js v16 o superior.
* Gestor de paquetes npm.

### Paso 1: Configurar el Servidor Backend (Apache/PHP/MySQL)
1. Copia o mueve la carpeta `backend` dentro de tu directorio público de Apache (ej. `C:/wamp64/www/carMeet/backend`).
2. Verifica que el módulo `mod_rewrite` esté activado en la configuración de tu Apache (`httpd.conf`). Esto permite que el archivo `.htaccess` dirija las peticiones a `index.php`.
3. Edita las credenciales de conexión en `backend/config/database.php` si es necesario:
   ```php
   define('DB_HOST', 'localhost');
   define('DB_USER', 'tu_usuario');
   define('DB_PASS', 'tu_contraseña');
   define('DB_NAME', 'carmeet_mx');
   ```

### Paso 2: Importar la Base de Datos
1. Accede a tu administrador de MySQL (ej. phpMyAdmin o MySQL Workbench).
2. Crea la base de datos:
   ```sql
   CREATE DATABASE carmeet_mx CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
3. Importa el archivo de estructura `database/schema.sql`.
4. Importa el archivo de datos de demostración `database/seeds.sql`.

> [!TIP]
> **Usuarios de Prueba creados (Contraseña para todos: `password123`):**
> * **Administrador:** `admin@carmeet.mx`
> * **Organizador:** `carlos@carmeet.mx`
> * **Staff:** `miguel@carmeet.mx`
> * **Participante:** `juan@carmeet.mx`

### Paso 3: Configurar e Iniciar el Frontend (React)
1. Abre tu terminal de comandos dentro de la carpeta `frontend/`.
2. Instala las dependencias del proyecto:
   ```bash
   npm install
   ```
3. Inicia el servidor de desarrollo local de Vite:
   ```bash
   npm run dev
   ```
4. Abre la dirección url provista en tu consola (generalmente `http://localhost:5173`) y comienza a interactuar con la plataforma.

---

## 11. Fases Futuras y Hoja de Ruta

Cualquier desarrollador que desee aportar valor inmediato al ecosistema puede enfocarse en estas iniciativas prioritarias de la Fase 2:

1. **Integración de Mapas en Tiempo Real:** Reemplazar las coordenadas lat/lng estáticas con un mapa dinámico (ej. Leaflet.js o Google Maps API) en el detalle del evento para guiar a los conductores directamente a la zona de exhibición.
2. **Sistema de Premiaciones y Votaciones:** Habilitar un portal interactivo dentro de la vista del evento donde los visitantes escaneen los vehículos estacionados y voten por categorías en tiempo real (ej. "Mejor Motor", "Pintura Destacada", "El más achaparrado/Stanced").
3. **Optimización de Carga Multimedia:** Desarrollar el adaptador de almacenamiento en el backend para comprimir y alojar las fotos de autos y banners en la nube (ej. Cloudinary o AWS S3) en lugar del sistema de archivos local.
4. **Notificaciones Push y Feed de Actividad:** Utilizar WebSockets para notificar instantáneamente a los dueños de autos cuando alguien guarde su carro en favoritos o un organizador publique cambios de última hora en el itinerario del meet.

---
*Este plan de implementación ha sido redactado con rigurosidad técnica para garantizar el crecimiento orgánico de la comunidad automotriz digital CarMeet MX.*
