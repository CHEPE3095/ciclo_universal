## Operación y mantenimiento

### Operación diaria (ciclo)
- Revisar bandeja de pedidos online.
- Confirmar/En camino/Entregado según avance.
- Facturar cuando se prepare el pedido:
  - Agregar notas/serie si aplica.
  - Verificar correo de facturación.
- Archivar pedidos ya resueltos (no se borra para el cliente).

### Operación diaria (tienda)
- Admin:
  - Mantener imágenes locales en tienda-online/imagenes.
  - Ajustar descripciones de tienda según temporada.
  - Administrar secciones: ofertas, más vendidos, categorías.

### Mantenimiento técnico
- Backend:
  - Reiniciar el servidor si se edita server.js.
  - Revisar logs ante fallos de correo/PDF.
- Base de datos:
  - Respaldos periódicos.
  - Validar integridad de llaves foráneas (secciones/items).
- Tienda:
  - Ctrl+F5 cuando cambie index.html.

### Solución de problemas (rápido)
- No salen secciones/categorías:
  - Confirmar que backend está reiniciado y que /tienda/secciones responde.
  - Verificar que hay items en la sección y visible=1.
- No aparece botón Admin:
  - Confirmar rol=admin en clientes.
  - Cerrar sesión e iniciar nuevamente para refrescar localStorage.
- Error al facturar:
  - Confirmar que el pedido no tenga id_venta.
  - Confirmar que EMAIL_* está configurado si requiere envío.
