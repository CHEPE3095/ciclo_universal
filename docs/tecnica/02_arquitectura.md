## Arquitectura

### Componentes
**1) Base de datos (MySQL)**
- Tablas operativas del ciclo: usuarios, categorias, productos, ventas, detalle_venta, movimientos_inventario, reparaciones, etc.
- Tablas e-commerce: clientes, pedidos, detalle_pedido
- Tablas de configuración tienda: tienda_secciones, tienda_seccion_items

**2) Backend (Node.js/Express)**
- Exposición de endpoints REST para ciclo + tienda online.
- Lógica de negocio:
  - Carrito/checkout (creación de pedido + detalle)
  - Conversión pedido → venta (facturación)
  - Generación PDF + envío correo (factura)
  - Administración de tienda (secciones configurables y metadatos de producto)

**3) Frontend ciclo (React)**
- Uso interno: gestión de inventario/ventas/reparaciones y bandeja de pedidos online.

**4) Tienda online (HTML/React)**
- Catálogo/Inicio/Categorías/Detalle producto/Carrito/Checkout
- Admin web (solo rol admin): imágenes, descripciones de tienda y secciones del inicio/categorías

### Flujo: pedido online
1. Cliente navega catálogo → agrega al carrito → checkout.
2. Backend crea:
   - pedido (pedidos)
   - detalle (detalle_pedido)
3. Admin (ciclo) ve el pedido, cambia estado y/o factura.
4. Facturar:
   - Inserta venta (ventas) + detalle_venta
   - Stock se descuenta por trigger en detalle_venta
   - Se genera y envía factura PDF
   - El pedido queda vinculado a la venta (id_venta) y no se puede facturar de nuevo

### Flujo: administración de tienda (web)
1. Admin inicia sesión en la tienda.
2. Admin configura:
   - Imagen y descripción de tienda por producto
   - Secciones: “Ofertas”, “Más vendidos”, “Bicicletas”, “Llantas”, etc.
3. Los clientes ven:
   - Inicio con secciones destacadas
   - Categorías como secciones (es_categoria=1)

### Puntos de integración clave
- Productos provienen del catálogo central (tabla productos).
- Metadatos “solo tienda” se guardan en columnas específicas:
  - imagen_url
  - tienda_descripcion
  - tienda_visible
- Secciones de inicio/categorías se basan en:
  - tienda_secciones (estructura y orden)
  - tienda_seccion_items (asignación de productos, orden, etiqueta y precio_oferta)
