## Manual de usuario — Administrador (Tienda Online)

### 1) Acceso
- Ingresa a la tienda online.
- Inicia sesión con un usuario con rol **admin**.
- Aparecerá el botón “Admin”.

### 2) Panel “Productos”
**Objetivo:** mantener la presentación del catálogo en la web sin tocar inventario del ciclo.
- Imagen del producto:
  - Local: escribe solo el nombre del archivo (ej: llanta-29.jpg) y coloca la imagen en tienda-online/imagenes
  - Externa: pega una URL completa (https://...)
- Descripción tienda:
  - Texto que verá el cliente en el detalle y listados.
  - Recomendado: compatibilidad, medidas, beneficios.
- Guardar cambios:
  - Guarda imagen_url y tienda_descripcion.

### 3) Panel “Secciones (Inicio)”
**Objetivo:** decidir qué secciones/categorías aparecen y qué productos contiene cada una.
- Crear sección:
  - Nombre (ej: Bicicletas)
  - Slug (ej: bicicletas)
  - Tipo (Carrusel/Grid)
  - Orden (número: menor sale primero)
  - Visible (mostrar u ocultar)
  - Categoría (marca para que aparezca en la navegación de Categorías)
- Agregar producto:
  - Selecciona producto
  - Orden (posición dentro de la sección)
  - Etiqueta (opcional, ej: OFERTA / NUEVO)
  - Precio oferta (opcional)
- Editar item:
  - Cambia orden, etiqueta y/o precio oferta.
- Quitar item:
  - Remueve el producto de la sección (no lo borra del catálogo).

### 4) Buenas prácticas recomendadas
- Mantén secciones “destacadas” separadas de secciones “categoría”:
  - Destacadas: Ofertas, Más vendidos, Novedades
  - Categorías: Bicicletas, Llantas, Neumáticos, Pinturas, Accesorios
- Controla el orden:
  - Orden de secciones y orden de productos dentro de cada sección.
