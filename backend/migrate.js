const db = require("./db");

const migrations = [
  "ALTER TABLE detalle_venta MODIFY COLUMN id_producto INT NULL;",
  "ALTER TABLE detalle_venta ADD COLUMN descripcion VARCHAR(255) AFTER id_producto;",
  "ALTER TABLE ventas ADD COLUMN estado ENUM('activa', 'anulada') DEFAULT 'activa' AFTER total;",
  "ALTER TABLE ventas ADD COLUMN cliente VARCHAR(100) DEFAULT 'Cliente de contado' AFTER fecha;",
  "ALTER TABLE reparaciones ADD COLUMN codigo VARCHAR(20) NULL;",
  "ALTER TABLE reparaciones ADD COLUMN tipo_bicicleta VARCHAR(100) NULL;",
  "ALTER TABLE reparaciones ADD COLUMN marca VARCHAR(100) NULL;",
  "ALTER TABLE reparaciones ADD COLUMN color VARCHAR(50) NULL;",
  "ALTER TABLE reparaciones ADD COLUMN observaciones TEXT NULL;",
  "ALTER TABLE reparaciones ADD UNIQUE KEY uniq_reparaciones_codigo (codigo);"
];

async function runMigrations() {
  for (const sql of migrations) {
    try {
      await new Promise((resolve, reject) => {
        db.query(sql, (err, result) => {
          if (err) {
            // Ignore error if column already exists
            if (err.code === 'ER_DUP_FIELDNAME' || err.code === 'ER_CANT_DROP_FIELD_OR_KEY' || err.code === 'ER_DUP_KEYNAME') {
              console.log(`Skipping: ${sql} (Already applied)`);
              return resolve();
            }
            return reject(err);
          }
          console.log(`Executed: ${sql}`);
          resolve(result);
        });
      });
    } catch (error) {
      console.error(`Error executing ${sql}:`, error);
    }
  }
  process.exit();
}

runMigrations();
