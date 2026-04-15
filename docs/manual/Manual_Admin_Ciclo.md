## Manual de usuario — Administrador (App del Ciclo)

### 1) Ingreso y navegación
- Inicia sesión en la app del ciclo.
- Usa el menú para acceder a Productos, Ventas/Reportes y Pedidos Online.

### 2) Gestión de productos (inventario)
**Objetivo:** mantener stock y precios del catálogo maestro.
- Crear/editar productos: nombre, descripción, precio y stock.
- Recomendación: el catálogo del ciclo es la “fuente de verdad” para inventario/precios.

### 3) Pedidos Online (bandeja)
**Objetivo:** ver qué pidió cada cliente y procesarlo.
- Lista pedidos con:
  - Cliente, teléfono, dirección
  - Productos (cantidad x nombre)
  - Total, método de pago, correo de facturación
  - Estado

**Estados sugeridos**
- pendiente: pedido recién recibido
- confirmado: pedido aceptado/preparándose
- en camino: enviado
- entregado: finalizado
- cancelado: no se procesará

### 4) Facturar pedido online
**Objetivo:** convertir pedido online en venta oficial y emitir factura.
1. Ubica el pedido.
2. (Opcional) Escribe notas / número de serie.
3. Clic en “Facturar”.
4. El sistema:
   - Crea una venta oficial.
   - Vincula el pedido con el número de factura.
   - Envía PDF al correo de facturación (si fue proporcionado).

**Importante**
- Un pedido ya facturado no debe permitir “Facturar” de nuevo.
- Puedes seguir cambiando el estado a “En camino” o “Entregado” después.

### 5) Archivar pedido en la bandeja
**Objetivo:** limpiar la vista del admin sin afectar el historial del cliente.
- Clic en “Borrar/Archivar” (según el botón).
- Esto oculta el pedido del panel admin, pero el cliente lo sigue viendo en “Mis pedidos”.

### 6) Reportes y facturas
- Revisar ventas y reportes.
- Ver factura/venta para validar:
  - Subtotal, IVA, total
  - Método de pago
  - Notas/serie cuando aplique
