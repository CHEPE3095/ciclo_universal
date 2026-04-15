## Seguridad y privacidad

### Roles y acceso
- cliente: navega, compra, ve sus pedidos.
- admin: puede administrar secciones/imagenes/descripciones de la tienda y usar funciones administrativas.

### Principios implementados
- Separación de contexto IA:
  - Modo cliente: no tiene acceso a datos financieros ni a información de otros clientes.
  - Modo admin: puede consultar información del negocio cuando aplica.

### Recomendaciones mínimas
- Contraseñas:
  - Evitar contraseñas por defecto en producción.
  - Rotar credenciales si se comparte el proyecto.
- Variables sensibles:
  - Configurar EMAIL_* (correo) por variables de entorno.
  - No versionar credenciales reales.
- CORS:
  - En producción, restringir orígenes permitidos.

### Riesgos comunes y mitigación
- Exposición de endpoints admin:
  - Actualmente el admin se valida con header x-admin-id.
  - Recomendado en producción: JWT/sesiones con expiración.
- Subida/hosting de imágenes:
  - Imágenes locales se sirven desde /imagenes (carpeta controlada).
  - Recomendado: sanitizar nombres y restringir extensiones al implementar subida automática.
