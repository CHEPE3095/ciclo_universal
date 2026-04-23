## Manual de usuario — Administrador (App del Ciclo)

### 1) Ingreso y navegación
- Inicia sesión en la app del ciclo.
- Usa el menú para acceder a Productos, Ventas/Reportes, Pedidos Online y Reparaciones.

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

### 7) Reparaciones (mantenimiento)
**Objetivo:** registrar, dar seguimiento y marcar entregas de bicicletas en reparación.

**Qué muestra la pantalla**
- Una tabla con máximo 10 reparaciones por página.
- Columnas principales: código, cliente, teléfono, fecha de ingreso, estado.
- Acciones por fila: ver detalle y entregar.

**Campos que maneja cada reparación**
- Código de reparación (automatico): formato `REP-000001`.
- Cliente:
  - Nombre del cliente
  - Teléfono
- Fechas:
  - Fecha de ingreso
  - Fecha de salida/entrega (se llena al entregar)
- Estado:
  - recibido
  - en reparación
  - listo
  - entregado
- Detalle de la bicicleta y trabajo:
  - Descripción del problema/reparación
  - Tipo de bicicleta
  - Marca
  - Color
  - Observaciones (opcional)

#### 7.1) Registrar una reparación
1. Entra al módulo “Reparaciones”.
2. Clic en “+ Nueva reparación”.
3. Completa los datos obligatorios:
   - Cliente, teléfono
   - Tipo bicicleta, marca, color
   - Descripción
4. (Opcional) Selecciona fecha de ingreso y agrega observaciones.
5. Clic en “Guardar”.
6. El sistema genera el código automáticamente y la reparación aparece en la tabla.

**Validaciones básicas**
- No permite guardar si falta información obligatoria (por ejemplo: cliente, teléfono, descripción, tipo, marca o color).

#### 7.2) Buscar una reparación
**Objetivo:** localizar rápidamente una reparación por cliente o por código.
- Usa el buscador superior.
- Puedes escribir:
  - Nombre del cliente (ej: “Juan”)
  - Código (ej: “REP-000123”)

#### 7.3) Ver detalle de una reparación
1. En la tabla, clic en “Ver”.
2. Se abre una ventana con:
   - Datos del cliente
   - Fechas de ingreso y salida
   - Estado
   - Tipo/marca/color
   - Descripción y observaciones

#### 7.4) Marcar como entregado
**Objetivo:** cerrar la reparación cuando se entrega al cliente.
- En la tabla o en el detalle, clic en “Entregar” / “Marcar como entregado”.
- Confirma la acción.
- El sistema:
  - Cambia el estado a `entregado`.
  - Llena la fecha de salida/entrega automáticamente (si no estaba definida).

**Importante**
- Una vez entregada, el botón de entregar queda deshabilitado para evitar cambios accidentales.

#### 7.5) Recomendaciones de uso (taller)
- Usa “recibido” cuando entra al taller y aún no se trabaja.
- Usa “en reparación” cuando ya está en proceso.
- Usa “listo” cuando ya está terminada y pendiente de retiro.
- Usa “entregado” cuando el cliente ya la retiró.
