# Integración de Login con Strapi

Este documento explica los cambios realizados para conectar el login con Strapi y proteger el acceso al campus.

## Cambios Realizados

### 1. **Servicio de API (`src/lib/api.ts`)**
   - Nuevo servicio que se conecta con los endpoints de autenticación de Strapi
   - Métodos disponibles:
     - `login()` - Autentica el usuario con email y contraseña
     - `getCurrentUser()` - Obtiene los datos del usuario actual
     - `logout()` - Limpia los datos locales
     - `register()` - Registra un nuevo usuario

### 2. **AuthContext Actualizado (`src/context/AuthContext.tsx`)**
   - Ahora usa Strapi en lugar de simulación local
   - Almacena el JWT token en localStorage
   - Valida el token al inicializar la app
   - Manejo de errores mejorado
   - Estados adicionales: `token`, `isLoading`, `error`

### 3. **Componente ProtectedRoute (`src/components/ProtectedRoute.tsx`)**
   - Componente que protege rutas requiriendo autenticación
   - Redirige automáticamente a `/login` si no está autenticado
   - Muestra un loader mientras verifica el estado de autenticación

### 4. **Campus Layout Protegido (`src/app/campus/layout.tsx`)**
   - Envuelto con `<ProtectedRoute>`
   - Solo usuarios autenticados pueden acceder al campus

### 5. **Página de Login Mejorada (`src/app/(marketing)/login/page.tsx`)**
   - Muestra mensajes de error del servidor
   - Desactiva inputs mientras se procesa el login
   - Redirige a `/campus` después del login exitoso

## Configuración Requerida

### 1. Variables de Entorno
Crea un archivo `.env.local` en la raíz del proyecto:

```env
NEXT_PUBLIC_STRAPI_URL=http://localhost:1337/api
```

La variable `NEXT_PUBLIC_STRAPI_URL` debe apuntar a tu instancia de Strapi.

### 2. Crear Usuarios en Strapi
1. Accede al panel de admin de Strapi: `http://localhost:1337/admin`
2. Ve a **Settings > Users**
3. Crea usuarios con email y contraseña
4. Estos usuarios pueden ahora usar el login de la app

### 3. Permitir Registro (Opcional)
Si deseas habilitar el registro de nuevos usuarios:

1. En Strapi, ve a **Settings > Roles > Public**
2. Habilita los permisos para `auth/local/register`

## Flujo de Autenticación

```
┌─────────────────────────────────────────────────────┐
│                    Usuario Visita App                │
└────────────────────┬────────────────────────────────┘
                     │
         ¿Está autenticado en localStorage?
                     │
         ┌───────────┴──────────┐
         │                      │
         ▼                      ▼
       SÍ                      NO
       │                       │
       │          Redirige a /login
       │                       │
       │          ┌────────────┴─────────┐
       │          │                      │
       │          ▼                      ▼
       │      Ingresa credenciales   Error en credenciales
       │          │                      │
       │          ▼                      ▼
       │      POST /auth/local       Muestra error
       │      a Strapi               │
       │          │                  └─ Reintentar
       │          ▼
       │      Recibe JWT token
       │          │
       │          ▼
       │      Almacena en localStorage
       │          │
       │          ▼
       ├─────────┘
       │
       ▼
    Acceso a /campus
    (ProtectedRoute permite acceso)
```

## Flow del Logout

```
Usuario clicks "Logout"
       │
       ▼
logout() en AuthContext
       │
       ├─ Borra JWT del localStorage
       ├─ Borra datos del usuario
       │
       ▼
Redirige a /
```

## Verificación de Implementación

### 1. Verificar Strapi está corriendo
```bash
cd backend
npm run dev
```

### 2. Verificar Next.js está corriendo
```bash
npm run dev:next
```

### 3. Probar el flujo:
1. Ve a `http://localhost:3000/login`
2. Intenta login sin credenciales válidas (debe mostrar error)
3. Login con usuario válido (debe redirigir a /campus)
4. Si intentas acceder a `/campus` sin login, redirige a login
5. Logout redirige a home

## Troubleshooting

### Error: "Cannot read property 'jwt' of undefined"
- Verifica que Strapi está corriendo en `http://localhost:1337`
- Verifica que `NEXT_PUBLIC_STRAPI_URL` está correcta en `.env.local`

### Login falla con "identifier or password is incorrect"
- Verifica que el usuario existe en Strapi
- Verifica que la contraseña es correcta

### Redirige a login incluso después de login exitoso
- Limpia el localStorage (F12 > Application > Local Storage > Elimina todos)
- Recarga la página

### El campus no se carga
- Verifica que AuthProvider está en el layout correcto
- Verifica que ProtectedRoute envuelve el contenido

## Seguridad

- Los tokens JWT se almacenan en localStorage (considera usar httpOnly cookies para producción)
- Las credenciales se envían solo por HTTPS en producción
- Valida los tokens en el backend de Strapi antes de acceder a datos sensibles

## Próximos Pasos (Opcional)

1. **Roles y Permisos**: Implementar diferentes niveles de acceso basados en roles
2. **Refresh Token**: Implementar refresh automático de tokens
3. **2FA**: Agregar autenticación de dos factores
4. **Recuperación de Contraseña**: Implementar olvide mi contraseña
