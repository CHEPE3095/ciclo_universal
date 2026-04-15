const db = require("./db");

const migrations = [
  // 1. Crear tabla de clientes
  `CREATE TABLE IF NOT EXISTS clientes (
    id_cliente INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    telefono VARCHAR(20),
    direccion TEXT,
    fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );`,

  // 2. Crear tabla de pedidos (órdenes online)
  `CREATE TABLE IF NOT EXISTS pedidos (
    id_pedido INT AUTO_INCREMENT PRIMARY KEY,
    id_cliente INT NOT NULL,
    fecha TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    total DECIMAL(10,2) NOT NULL,
    estado ENUM('pendiente', 'confirmado', 'en camino', 'entregado', 'cancelado') DEFAULT 'pendiente',
    metodo_pago VARCHAR(50),
    comprobante_pago VARCHAR(255),
    FOREIGN KEY (id_cliente) REFERENCES clientes(id_cliente)
  );`,

  // 3. Crear tabla de detalle de pedidos
  `CREATE TABLE IF NOT EXISTS detalle_pedido (
    id_detalle INT AUTO_INCREMENT PRIMARY KEY,
    id_pedido INT NOT NULL,
    id_producto INT NOT NULL,
    precio DECIMAL(10,2) NOT NULL,
    cantidad INT NOT NULL,
    subtotal DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (id_pedido) REFERENCES pedidos(id_pedido),
    FOREIGN KEY (id_producto) REFERENCES productos(id_producto)
  );`,

  // 4. Tienda online: campos y configuración por producto
  `ALTER TABLE productos ADD COLUMN imagen_url VARCHAR(255) NULL;`,
  `ALTER TABLE productos ADD COLUMN tienda_descripcion TEXT NULL;`,
  `ALTER TABLE productos ADD COLUMN tienda_visible TINYINT(1) DEFAULT 1;`,

  // 5. Tienda online: secciones configurables (ofertas, más vendidos, etc.)
  `CREATE TABLE IF NOT EXISTS tienda_secciones (
    id_seccion INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    slug VARCHAR(50) NOT NULL UNIQUE,
    tipo ENUM('carrusel','grid') NOT NULL DEFAULT 'carrusel',
    visible TINYINT(1) DEFAULT 1,
    orden INT DEFAULT 0
  );`,

  `CREATE TABLE IF NOT EXISTS tienda_seccion_items (
    id_item INT AUTO_INCREMENT PRIMARY KEY,
    id_seccion INT NOT NULL,
    id_producto INT NOT NULL,
    orden INT DEFAULT 0,
    etiqueta VARCHAR(50) NULL,
    precio_oferta DECIMAL(10,2) NULL,
    UNIQUE KEY uniq_seccion_producto (id_seccion, id_producto),
    FOREIGN KEY (id_seccion) REFERENCES tienda_secciones(id_seccion) ON DELETE CASCADE,
    FOREIGN KEY (id_producto) REFERENCES productos(id_producto) ON DELETE CASCADE
  );`,

  // 6. Secciones base
  `INSERT INTO tienda_secciones (nombre, slug, tipo, visible, orden)
   VALUES ('Productos en Oferta', 'ofertas', 'carrusel', 1, 1),
          ('Más Vendidos', 'mas-vendidos', 'carrusel', 1, 2)
   ON DUPLICATE KEY UPDATE
     nombre = VALUES(nombre),
     tipo = VALUES(tipo),
     visible = VALUES(visible),
     orden = VALUES(orden);`
];

async function runMigrations() {
  console.log("🚀 Iniciando migraciones de E-commerce...");
  for (const sql of migrations) {
    try {
      await new Promise((resolve, reject) => {
        db.query(sql, (err, result) => {
          if (err) return reject(err);
          console.log(`✅ Ejecutado: ${sql.substring(0, 50)}...`);
          resolve(result);
        });
      });
    } catch (error) {
      console.error(`❌ Error ejecutando migración:`, error);
    }
  }
  console.log("✨ Migraciones completadas.");
  process.exit();
}

runMigrations();
