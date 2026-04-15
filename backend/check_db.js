const db = require("./db");
db.query("DESCRIBE detalle_venta", (err, result) => {
    if (err) console.error(err);
    else console.log(JSON.stringify(result, null, 2));
    process.exit();
});