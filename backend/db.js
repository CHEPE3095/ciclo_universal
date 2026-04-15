const mysql = require("mysql2");

const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "JLmt1972",
    database: "ciclo_universal"
});

db.connect((err) => {

    if (err) {
        console.log("Error conectando a MySQL");
        console.log(err);
        return;
    }

    console.log(" Conectado a MySQL");

});

module.exports = db;