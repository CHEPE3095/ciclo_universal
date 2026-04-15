## Configuración local

### Requisitos
- Node.js (LTS recomendado)
- MySQL en ejecución

### Estructura de carpetas (alto nivel)
- backend\: API Express + conexión MySQL + facturación (PDF/correo)
- frontend\: aplicación React del ciclo
- tienda-online\: tienda web (archivo index.html)

### 1) Base de datos
1. Crear una base MySQL para el proyecto.
2. Configurar credenciales en el backend.
3. Ejecutar migraciones:
   - Script principal: backend/migrate_ecommerce.js

### 2) Backend (API)
1. Ir a la carpeta backend
2. Instalar dependencias
3. Iniciar servidor

### 3) Frontend ciclo (React)
1. Ir a la carpeta frontend
2. Instalar dependencias
3. Iniciar la app

### 4) Tienda online
La tienda se sirve como estática desde el backend.
- URL: /tienda/index.html
- Imágenes locales: /imagenes/<archivo>

### Variables y correo
El envío de facturas por correo depende de variables de entorno (EMAIL_HOST/EMAIL_PORT/EMAIL_USER/EMAIL_PASS).
Si no están configuradas, la facturación puede funcionar pero el envío puede fallar.

### Recomendación de operación
- Si se editan rutas del backend (server.js), reiniciar el servidor.
- Si se edita tienda-online/index.html, recargar el navegador (ideal: Ctrl+F5).
