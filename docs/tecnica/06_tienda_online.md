## Tienda online

### Ubicación y acceso
- Código: tienda-online/index.html
- Acceso local: http://localhost:3001/tienda/index.html
- Imágenes locales: http://localhost:3001/imagenes/<archivo>

### Vistas principales
**Inicio**
- Banner + buscador con sugerencias
- Navegación a categorías configuradas (secciones con es_categoria=1)
- Secciones destacadas (ofertas, más vendidos, etc.)

**Categorías**
- Muestra productos por sección/categoría (configurada por admin)
- Búsqueda global en categorías (muestra resultados)
- Ver más (paginación incremental)

**Detalle de producto**
- Foto grande
- Precio (incluye precio oferta cuando aplica)
- Descripción (tienda_descripcion si existe, si no usa descripcion)
- Selector de cantidad + botón agregar al carrito

**Carrito/Checkout**
- Ajuste de cantidades según stock
- Captura dirección y correo de facturación (checkout)
- Pasarela simulada (tarjeta / SINPE, etc., según configuración)

**Mis pedidos**
- Lista pedidos del cliente con estado
- Cancelación si aplica según reglas

### Administración web (rol admin)
**Acceso**
- Iniciar sesión con un usuario que tenga rol=admin.

**Productos**
- Editar:
  - imagen_url (local: nombre archivo, o URL externa)
  - tienda_descripcion (texto solo para tienda)

**Secciones (Inicio)**
- Crear/editar secciones
- Marcar “Categoría” para mostrar en navegación de Categorías
- Agregar/quitar productos en secciones
- Definir:
  - orden
  - etiqueta (ej: OFERTA)
  - precio_oferta (opcional)

### Buenas prácticas de contenido
- Imágenes:
  - Preferir nombres cortos sin espacios: llanta-29.jpg
  - Guardar en tienda-online/imagenes
- Descripciones:
  - En tienda_descripcion usar texto orientado al cliente (beneficios, compatibilidad, medidas)
- Ofertas:
  - Usar etiqueta y precio_oferta en el item de sección
