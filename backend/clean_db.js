const db = require("./db");

async function cleanDatabase() {
    try {
        console.log("🧹 Iniciando limpieza de base de datos...");

        // Desactivar temporalmente las restricciones de llave foránea para limpiar las tablas
        await new Promise((resolve, reject) => {
            db.query("SET FOREIGN_KEY_CHECKS = 0", (err) => err ? reject(err) : resolve());
        });

        const tables = ["detalle_venta", "ventas", "productos", "movimientos_inventario"];

        for (const table of tables) {
            await new Promise((resolve, reject) => {
                db.query(`TRUNCATE TABLE ${table}`, (err) => {
                    if (err) {
                        console.log(`⚠️ Error al limpiar ${table} (posiblemente no existe):`, err.code);
                        return resolve(); // Continuar con la siguiente
                    }
                    console.log(`✅ Tabla ${table} vaciada correctamente.`);
                    resolve();
                });
            });
        }

        // Reactivar las restricciones
        await new Promise((resolve, reject) => {
            db.query("SET FOREIGN_KEY_CHECKS = 1", (err) => err ? reject(err) : resolve());
        });

        console.log("✨ Limpieza completada con éxito.");
        process.exit(0);
    } catch (error) {
        console.error("❌ Error fatal durante la limpieza:", error);
        process.exit(1);
    }
}

cleanDatabase();
