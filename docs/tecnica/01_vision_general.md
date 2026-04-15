## Visión general

### Propósito
Sistema integral para un taller/tienda de bicicletas que combina:
- Gestión interna (inventario, ventas, reparaciones, reportes) en la aplicación del ciclo.
- Tienda online para clientes (catálogo, carrito, pedidos, seguimiento).
- Panel de mantenimiento web (admin) para configurar la tienda (imágenes, descripciones y secciones).

### Stack tecnológico
- Frontend (Ciclo): React
- Backend: Node.js + Express
- Base de datos: MySQL
- Tienda Online: SPA en un único archivo HTML (React vía CDN + Tailwind) servida como estática

### Módulos principales
**Aplicación del ciclo (React)**
- Gestión de productos (stock, precio, estado)
- Gestión de ventas y facturas (PDF, correo)
- Gestión de pedidos online (bandeja/admin): estados, facturación, notas/serie, archivado para admin

**Backend (Express)**
- API de productos, categorías, clientes, pedidos
- Facturación de pedidos: convierte pedido online a venta oficial
- Generación y envío de factura PDF por correo
- Endpoints específicos de tienda (secciones configurables, categorías, administración)

**Tienda Online (HTML/React)**
- Inicio: secciones destacadas configurables y navegación por categorías
- Categorías: listado por secciones tipo categoría (configurable desde Admin)
- Búsqueda global: sugerencias + resultados
- Detalle de producto: foto, precio, descripción, cantidad, carrito
- Admin web: mantenimiento de tienda (productos y secciones)

### Convenciones relevantes
- Moneda: Colones (₡)
- IVA: 13% (cuando aplica a cálculos de subtotal/iva)
- Persistencia de sesión/estado de navegación en localStorage (tienda y ciclo)
