## Backlog inicial (propuesta)

### Épica: Tienda Online — Catálogo y UX
- Historia: Como cliente, quiero ver productos por categorías configuradas para encontrar rápido lo que necesito.
  - Criterios:
    - Categorías visibles se definen en Admin (secciones es_categoria=1)
    - Búsqueda global encuentra productos en todas las categorías
- Historia: Como cliente, quiero ver el detalle del producto (foto, precio, descripción) para decidir compra.
  - Criterios:
    - Detalle abre desde inicio/categorías/búsqueda
    - Respeta precio_oferta si existe
- Historia: Como cliente, quiero agregar cantidades desde el detalle del producto.

### Épica: Tienda Online — Checkout y pedidos
- Historia: Como cliente, quiero ingresar dirección exacta en checkout.
- Historia: Como cliente, quiero indicar el correo donde deseo recibir la factura.
- Historia: Como cliente, quiero ver “Mis pedidos” con estado y poder cancelar si está pendiente.

### Épica: Admin Tienda — Mantenimiento de contenido
- Historia: Como admin, quiero asignar imágenes locales o URLs a productos.
- Historia: Como admin, quiero definir descripciones específicas para la tienda.
- Historia: Como admin, quiero crear secciones (ofertas/mas vendidos/categorías) y ordenar productos dentro de ellas.

### Épica: Admin Ciclo — Operación de pedidos online
- Historia: Como admin, quiero ver el detalle de productos dentro de cada pedido.
- Historia: Como admin, quiero facturar un pedido y que no se pueda facturar dos veces.
- Historia: Como admin, quiero archivar pedidos del panel sin borrarlos para el cliente.

### Épica: Facturación
- Historia: Como admin, quiero agregar notas/número de serie y que aparezca en la factura PDF.
- Historia: Como sistema, quiero enviar la factura al correo de facturación automáticamente.

### Épica: Seguridad
- Historia: Como cliente, el chat no debe exponer ventas/facturas ni datos de otros clientes.
- Historia: Como admin, quiero acceso seguro a endpoints de administración.
