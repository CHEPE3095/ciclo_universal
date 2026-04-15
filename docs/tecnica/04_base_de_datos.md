## Base de datos (MySQL)

### Tablas principales (resumen)
**Catálogo e inventario**
- categorias: catálogo de categorías internas
- productos: catálogo maestro de productos

**Ventas (ciclo)**
- ventas: cabecera de ventas
- detalle_venta: líneas por producto
- movimientos_inventario: bitácora de entradas/salidas

**E-commerce**
- clientes: usuarios de la tienda online (incluye rol cliente/admin)
- pedidos: cabecera de pedido online
- detalle_pedido: líneas del pedido online

**Configuración de tienda**
- tienda_secciones: define secciones visibles en inicio y/o categorías (orden, tipo, es_categoria)
- tienda_seccion_items: asigna productos a secciones, con orden, etiqueta y precio_oferta

### Columnas relevantes
**productos**
- imagen_url: imagen que se muestra en la tienda (archivo local o URL externa)
- tienda_descripcion: texto “solo tienda” editable desde Admin web
- tienda_visible: permite ocultar producto en la tienda sin afectar el ciclo

**pedidos**
- id_venta: vínculo a venta oficial una vez facturado (evita facturar varias veces)
- oculto_admin: permite “archivar” en el panel del ciclo sin borrar el pedido para el cliente

**clientes**
- rol: 'cliente' | 'admin'

### Reglas de negocio (resumen)
- Un pedido puede pasar por estados (pendiente, confirmado, en camino, entregado, cancelado).
- Facturar un pedido:
  - Crea una venta oficial + detalle_venta
  - Vincula pedidos.id_venta y bloquea facturación duplicada
- Inventario:
  - El descuento de stock se realiza por trigger en detalle_venta (según la configuración del sistema)

### Notas operativas
- Si se agregan columnas nuevas, actualizar:
  - migraciones (migrate_ecommerce.js)
  - consultas del backend (server.js)
  - pantallas admin (React / tienda-online)
