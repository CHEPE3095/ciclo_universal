## API Backend (Express)

### Base URL
- Local: http://localhost:3001

### Endpoints generales (ciclo)
**Productos**
- GET /productos: lista productos (catálogo maestro)
- POST /productos: crear producto
- PUT /productos/:id: actualizar producto (nombre/descripcion/precio/stock; opcional imagen_url)

**Categorías**
- GET /tienda/categorias: lista categorías (tabla categorias)

**Clientes (tienda)**
- POST /clientes/registro: registrar cliente
- POST /clientes/login: login cliente (retorna perfil + rol)
- PUT /clientes/perfil/:id: actualizar perfil
- GET /clientes/:id/pedidos: historial de pedidos del cliente

**Pedidos**
- POST /pedidos: crear pedido online + detalle
- GET /pedidos: lista pedidos para admin ciclo (incluye items; oculta archivados)
- PUT /pedidos/:id: actualizar estado (ej: cancelado)
- DELETE /pedidos/:id: archivar/ocultar pedido para admin (no elimina el historial del cliente)

**Facturación**
- POST /pedidos/:id/facturar: convierte pedido a venta oficial
  - Bloquea facturación duplicada si pedidos.id_venta ya existe
  - Inserta venta + detalle_venta
  - Vincula pedidos.id_venta
  - Genera y envía PDF (si hay email de facturación)

### Endpoints de tienda (clientes)
**Catálogo para tienda**
- GET /tienda/productos: lista productos visibles para tienda, con metadatos (imagen_url, tienda_descripcion)
- GET /tienda/secciones: secciones visibles + items (para Inicio/Categorías)

### Endpoints de tienda (admin)
Todos requieren header:
- x-admin-id: <id_cliente> (debe tener rol=admin)

**Secciones**
- GET /tienda/admin/secciones: todas las secciones + items
- POST /tienda/admin/secciones: crear sección
- PUT /tienda/admin/secciones/:id: actualizar sección (nombre, tipo, visible, orden, es_categoria)

**Items en secciones**
- POST /tienda/admin/secciones/:id/items: agregar producto a sección (orden, etiqueta, precio_oferta)
- PUT /tienda/admin/items/:id: actualizar orden/etiqueta/precio_oferta
- DELETE /tienda/admin/items/:id: quitar producto de la sección

**Metadatos de producto (solo tienda)**
- PUT /tienda/admin/productos/:id: actualizar imagen_url, tienda_descripcion, tienda_visible

### Archivos estáticos
- /tienda → sirve tienda-online (index.html)
- /imagenes → sirve tienda-online/imagenes (fotos locales)
