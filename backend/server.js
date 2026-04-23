require('dotenv').config();
const express = require("express");
const cors = require("cors");
const db = require("./db");
const nodemailer = require("nodemailer");
const PDFDocument = require("pdfkit-table");
const path = require("path");

const app = express();

app.use(cors());
app.use(express.json());

// Servir la tienda online como archivos estáticos
app.use("/tienda", express.static(path.join(__dirname, "../tienda-online")));
// Servir carpeta de imágenes específicamente para la tienda
app.use("/imagenes", express.static(path.join(__dirname, "../tienda-online/imagenes")));

// Configuración de Nodemailer
const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    secure: process.env.EMAIL_PORT == 465, // true para 465, false para otros
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});

// Función reutilizable para generar PDF y enviar por correo
async function generarYEnviarFactura(id_factura, email_destino) {
    // Obtener datos de la factura
    const [venta] = await db.promise().query("SELECT * FROM ventas WHERE id_venta = ?", [id_factura]);
    if (venta.length === 0) throw new Error(`No se encontró la factura #${id_factura}`);

    const [items] = await db.promise().query("SELECT * FROM detalle_venta WHERE id_venta = ?", [id_factura]);
    
    // Generar PDF
    const doc = new PDFDocument({ margin: 30, size: 'A4' });
    let chunks = [];
    doc.on('data', chunk => chunks.push(chunk));
    
    // Encabezado del PDF
    doc.fontSize(20).text("CICLO UNIVERSAL", { align: "center" });
    doc.fontSize(10).text("Guanacaste, Costa Rica", { align: "center" });
    doc.moveDown();
    doc.fontSize(14).text(`FACTURA #${id_factura}`, { align: "center" });
    doc.moveDown();
    
    doc.fontSize(10).text(`Cliente: ${venta[0].cliente}`);
    doc.text(`Fecha: ${new Date(venta[0].fecha).toLocaleString('es-CR')}`);
    doc.text(`Método de Pago: ${venta[0].metodo_pago.toUpperCase()}`);
    
    // Si hay notas, las mostramos de forma destacada antes de la tabla
    if (venta[0].notas && venta[0].notas.trim() !== "") {
        doc.moveDown(0.5);
        doc.font("Helvetica-Bold").fontSize(11).text("NOTAS / DETALLES:");
        doc.font("Helvetica").fontSize(10).text(venta[0].notas);
        doc.moveDown(0.5);
    }
    
    doc.moveDown();

    // Tabla de items
    const table = {
        title: "Detalle de Productos",
        headers: ["Descripción", "Precio Unit.", "Cant.", "Subtotal"],
        rows: items.map(item => [
            item.descripcion || "Producto",
            `C. ${parseFloat(item.precio).toLocaleString()}`,
            item.cantidad.toString(),
            `C. ${parseFloat(item.subtotal).toLocaleString()}`
        ])
    };

    await doc.table(table, { 
        prepareHeader: () => doc.font("Helvetica-Bold").fontSize(10),
        prepareRow: (row, indexColumn, indexRow, rectRow, rectCell) => doc.font("Helvetica").fontSize(10)
    });

    doc.moveDown();
    doc.fontSize(12).font("Helvetica-Bold").text(`TOTAL: C. ${parseFloat(venta[0].total).toLocaleString()}`, { align: "right" });
    
    doc.moveDown();
    doc.fontSize(8).font("Helvetica").text('Autorizada mediante Oficio No. 05-0001-97 del 01-10 de la A.RT de Guanacaste', { align: "center" });
    doc.text('Regimen Simplificado 01/02/2016', { align: "center" });

    doc.end();

    // Convertir chunks a Buffer para enviar
    const pdfBuffer = await new Promise((resolve) => {
        doc.on('end', () => resolve(Buffer.concat(chunks)));
    });
    
    const mailOptions = {
        from: `"Ciclo Universal" <${process.env.EMAIL_USER}>`,
        to: email_destino,
        subject: `Factura #${id_factura} - Ciclo Universal`,
        text: `Hola ${venta[0].cliente},\n\nAdjunto encontrarás la factura #${id_factura} de tu compra en Ciclo Universal.\n\nTotal: ₡${venta[0].total.toLocaleString()}\n\n¡Gracias por preferirnos!`,
        attachments: [
            {
                filename: `Factura_${id_factura}_CicloUniversal.pdf`,
                content: pdfBuffer
            }
        ]
    };

    return transporter.sendMail(mailOptions);
}

/* IA - CONSULTAR ASISTENTE GEMINI (CONFIGURACIÓN FINAL) */
app.post("/ia/consultar", async (req, res) => {
    const { mensaje, modo, id_cliente } = req.body; // modo: 'admin' o 'cliente'
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
        return res.status(500).json({ mensaje: "Error: GEMINI_API_KEY no configurada en .env" });
    }

    try {
        const [productos] = await db.promise().query("SELECT id_producto, nombre, stock, precio FROM productos WHERE activo = TRUE");
        
        let prompt = "";
        let contextData = {};

        if (modo === "cliente") {
            // --- MODO CLIENTE: PRIVACIDAD TOTAL ---
            // Solo pasamos datos públicos: nombre, descripción y precio.
            const productosPublicos = productos.map(p => ({ 
                nombre: p.nombre, 
                precio: p.precio, 
                descripcion: p.descripcion 
            }));

            prompt = `
                Eres el Asistente de Ventas de la tienda online "Ciclo Universal". 
                Tu única función es ayudar a los clientes con información de productos y sus pedidos.
                
                REGLAS ESTRICTAS DE SEGURIDAD:
                1. NO TIENES ACCESO a datos de ventas, ingresos, facturación, ni estadísticas del negocio.
                2. SI EL USUARIO PREGUNTA sobre ventas, dinero ganado, facturas o datos internos, responde: "Lo siento, como asistente de ventas no tengo acceso a información financiera de la empresa. ¿En qué más puedo ayudarte con nuestros productos?"
                3. SOLO puedes consultar pedidos usando la herramienta 'consultar_pedido' para el cliente con ID: ${id_cliente || 'No identificado'}.
                
                INFORMACIÓN DE PRODUCTOS DISPONIBLE:
                ${JSON.stringify(productosPublicos)}
                
                Pregunta del cliente: "${mensaje}"
            `;
        } else {
            // --- MODO ADMIN: ACCESO TOTAL (Como estaba antes) ---
            const [ventasHoy] = await db.promise().query("SELECT v.total, v.metodo_pago, v.cliente FROM ventas v WHERE DATE(v.fecha) = DATE(SUBTIME(NOW(), '06:00:00')) AND v.estado != 'anulada'");
            const [ventasAyer] = await db.promise().query("SELECT SUM(total) as total, COUNT(*) as cantidad FROM ventas WHERE DATE(fecha) = DATE_SUB(DATE(SUBTIME(NOW(), '06:00:00')), INTERVAL 1 DAY) AND estado != 'anulada'");
            const [ventasMes] = await db.promise().query("SELECT SUM(total) as total, COUNT(*) as cantidad FROM ventas WHERE MONTH(fecha) = MONTH(SUBTIME(NOW(), '06:00:00')) AND YEAR(fecha) = YEAR(SUBTIME(NOW(), '06:00:00')) AND estado != 'anulada'");
            const [pedidosPendientes] = await db.promise().query("SELECT COUNT(*) as cantidad FROM pedidos WHERE estado = 'pendiente'");
            const [anuladasAyer] = await db.promise().query("SELECT COUNT(*) as cantidad, SUM(total) as total FROM ventas WHERE DATE(fecha) = DATE_SUB(DATE(SUBTIME(NOW(), '06:00:00')), INTERVAL 1 DAY) AND estado = 'anulada'");
            const [anuladasHoy] = await db.promise().query("SELECT COUNT(*) as cantidad, SUM(total) as total FROM ventas WHERE DATE(fecha) = DATE(SUBTIME(NOW(), '06:00:00')) AND estado = 'anulada'");

            prompt = `
                Eres el Asistente Inteligente de GESTIÓN de "Ciclo Universal". Ayudas al DUEÑO del negocio.
                
                INFORMACIÓN DEL NEGOCIO:
                - Inventario: ${JSON.stringify(productos)}
                - Ventas de HOY: ${JSON.stringify(ventasHoy)}
                - Ventas de AYER: ${JSON.stringify(ventasAyer[0])}
                - Ventas del MES: ${JSON.stringify(ventasMes[0])}
                - Pedidos ONLINE pendientes: ${pedidosPendientes[0].cantidad}
                - Facturas ANULADAS Hoy/Ayer: ${JSON.stringify({ hoy: anuladasHoy[0], ayer: anuladasAyer[0] })}
                - Fecha/Hora: ${new Date().toLocaleString('es-CR', { timeZone: 'America/Costa_Rica' })}
                
                INSTRUCCIONES:
                1. Tienes acceso a todas las herramientas: agregar_producto, editar_producto, enviar_factura_email, analizar_encuestas.
                
                Pregunta del dueño: "${mensaje}"
            `;
        }

        const tools = [
            {
                function_declarations: [
                    {
                        name: "agregar_producto",
                        description: "Agrega un nuevo producto al inventario (SOLO ADMIN)",
                        parameters: {
                            type: "object",
                            properties: {
                                nombre: { type: "string" },
                                descripcion: { type: "string" },
                                precio: { type: "number" },
                                stock: { type: "number" }
                            },
                            required: ["nombre", "precio", "stock"]
                        }
                    },
                    {
                        name: "editar_producto",
                        description: "Edita un producto (SOLO ADMIN)",
                        parameters: {
                            type: "object",
                            properties: {
                                id_producto: { type: "number" },
                                nombre: { type: "string" },
                                precio: { type: "number" },
                                stock: { type: "number" }
                            },
                            required: ["id_producto"]
                        }
                    },
                    {
                        name: "enviar_factura_email",
                        description: "Envía factura por email (SOLO ADMIN)",
                        parameters: {
                            type: "object",
                            properties: {
                                id_factura: { type: "number" },
                                email_destino: { type: "string" }
                            },
                            required: ["id_factura", "email_destino"]
                        }
                    },
                    {
                        name: "consultar_pedido",
                        description: "Consulta el estado de un pedido online",
                        parameters: {
                            type: "object",
                            properties: {
                                id_pedido: { type: "number" }
                            },
                            required: ["id_pedido"]
                        }
                    },
                    {
                        name: "enviar_link_encuesta",
                        description: "Envía link de Google Forms (ADMIN)",
                        parameters: {
                            type: "object",
                            properties: {
                                email_destino: { type: "string" },
                                link_encuesta: { type: "string" }
                            },
                            required: ["email_destino", "link_encuesta"]
                        }
                    },
                    {
                        name: "analizar_encuestas",
                        description: "Analiza encuestas en DB (SOLO ADMIN)",
                        parameters: {
                            type: "object",
                            properties: {}
                        }
                    }
                ]
            }
        ];

        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${apiKey}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                tools: tools
            })
        });

        const data = await response.json();
        const part = data.candidates?.[0]?.content?.parts?.[0];

        if (part?.functionCall) {
            const { name, args } = part.functionCall;
            
            if (name === "agregar_producto") {
                const { nombre, descripcion, precio, stock } = args;
                const sql = "INSERT INTO productos (nombre, descripcion, precio, stock) VALUES (?, ?, ?, ?)";
                
                await db.promise().query(sql, [nombre, descripcion || "", precio, stock]);
                
                return res.json({ 
                    respuesta: `✅ ¡Listo! He agregado "${nombre}" al inventario con un precio de ₡${precio.toLocaleString()} y ${stock} unidades.` 
                });
            }

            if (name === "editar_producto") {
                const { id_producto, nombre, precio, stock } = args;
                let updates = [];
                let values = [];

                if (nombre) { updates.push("nombre = ?"); values.push(nombre); }
                if (precio) { updates.push("precio = ?"); values.push(precio); }
                if (stock !== undefined) { updates.push("stock = ?"); values.push(stock); }

                if (updates.length === 0) {
                    return res.json({ respuesta: "No me indicaste qué cambios hacer en el producto." });
                }

                values.push(id_producto);
                const sql = `UPDATE productos SET ${updates.join(", ")} WHERE id_producto = ?`;
                
                await db.promise().query(sql, values);
                
                return res.json({ 
                    respuesta: `✅ He actualizado el producto #${id_producto} correctamente con los nuevos datos.` 
                });
            }

            if (name === "enviar_factura_email") {
                const { id_factura, email_destino } = args;
                try {
                    await generarYEnviarFactura(id_factura, email_destino);
                    return res.json({ respuesta: `✅ ¡Listo! He generado el PDF y enviado la factura #${id_factura} con éxito al correo ${email_destino}.` });
                } catch (err) {
                    console.error("Error al enviar factura:", err);
                    return res.json({ respuesta: `❌ Hubo un error al intentar enviar el correo. Por favor verifica la configuración SMTP.` });
                }
            }

            if (name === "enviar_link_encuesta") {
                const { email_destino, link_encuesta } = args;
                
                const mailOptions = {
                    from: `"Ciclo Universal" <${process.env.EMAIL_USER}>`,
                    to: email_destino,
                    subject: `Encuesta de Satisfacción - Ciclo Universal`,
                    html: `
                        <div style="font-family: Arial, sans-serif; max-width: 600px; border: 1px solid #eee; padding: 20px;">
                            <h2 style="color: #2c3e50;">¡Queremos escucharte!</h2>
                            <p>En <strong>Ciclo Universal</strong> nos importa mucho tu opinión para seguir mejorando.</p>
                            <p>Te invitamos a llenar esta breve encuesta sobre sistemas inteligentes y gestión de negocios:</p>
                            <div style="text-align: center; margin: 30px 0;">
                                <a href="${link_encuesta}" style="background-color: #0bb80beb; color: white; padding: 12px 25px; text-decoration: none; borderRadius: 5px; font-weight: bold;">Llenar Encuesta</a>
                            </div>
                            <p>¡Muchas gracias por tu tiempo!</p>
                            <hr/>
                            <p style="font-size: 0.8rem; color: #888;">Ciclo Universal - Guanacaste, Costa Rica</p>
                        </div>
                    `
                };

                try {
                    await transporter.sendMail(mailOptions);
                    return res.json({ respuesta: `✅ He enviado el enlace de la encuesta con éxito al correo ${email_destino}.` });
                } catch (err) {
                    console.error("Error al enviar encuesta:", err);
                    return res.json({ respuesta: `❌ No pude enviar el correo. Verifica tu configuración SMTP.` });
                }
            }

            if (name === "consultar_pedido") {
                const { id_pedido } = args;
                
                // Si estamos en modo cliente, verificar que el pedido pertenezca al cliente actual
                let sqlQuery = `
                    SELECT p.*, c.nombre as cliente_nombre 
                    FROM pedidos p 
                    JOIN clientes c ON p.id_cliente = c.id_cliente 
                    WHERE p.id_pedido = ?
                `;
                let queryParams = [id_pedido];

                if (modo === "cliente") {
                    if (!id_cliente) {
                        return res.json({ respuesta: "❌ Debes iniciar sesión para consultar el estado de tu pedido." });
                    }
                    sqlQuery += " AND p.id_cliente = ?";
                    queryParams.push(id_cliente);
                }

                const [pedido] = await db.promise().query(sqlQuery, queryParams);

                if (pedido.length === 0) {
                    return res.json({ respuesta: `❌ No encontré ningún pedido con el número #${id_pedido}${modo === 'cliente' ? ' asociado a tu cuenta' : ''}.` });
                }

                const [items] = await db.promise().query(`
                    SELECT dp.*, pr.nombre as producto_nombre 
                    FROM detalle_pedido dp 
                    JOIN productos pr ON dp.id_producto = pr.id_producto 
                    WHERE dp.id_pedido = ?
                `, [id_pedido]);

                let detalleText = items.map(i => `- ${i.producto_nombre} (x${i.cantidad})`).join("\n");
                
                return res.json({ 
                    respuesta: `📦 *Pedido #${id_pedido}*\nCliente: ${pedido[0].cliente_nombre}\nEstado: *${pedido[0].estado.toUpperCase()}*\nTotal: ₡${pedido[0].total.toLocaleString()}\n\nProductos:\n${detalleText}\n\n¿En qué más puedo ayudarte?` 
                });
            }

            if (name === "analizar_encuestas") {
                const [encuestas] = await db.promise().query("SELECT * FROM encuestas ORDER BY fecha DESC");
                if (encuestas.length === 0) {
                    return res.json({ respuesta: "Aún no hay respuestas en la encuesta para analizar." });
                }
                
                return res.json({ 
                    respuesta: `He analizado las ${encuestas.length} encuestas recibidas. Aquí tienes los datos crudos para que los analices: ${JSON.stringify(encuestas)}. Por favor, haz un resumen profesional de los puntos más importantes (edad promedio, ocupación común, problemas de inventario, interés en IA, etc.)` 
                });
            }
        }

        if (part?.text) {
            res.json({ respuesta: part.text });
        } else if (data.error) {
            console.error("Error API Google:", data.error);
            res.status(500).json({ mensaje: "IA no disponible", detalle: data.error.message });
        } else {
            console.error("Respuesta inesperada de Google:", data);
            res.status(500).json({ mensaje: "IA no disponible (respuesta vacía o bloqueada)" });
        }
    } catch (error) {
        console.error("Error servidor IA:", error);
        res.status(500).json({ mensaje: "Error interno" });
    }
});

/* RUTA TEST */

app.get("/", (req,res)=>{
    res.send("API Ciclo Universal funcionando ");
});

/* EDITAR PRODUCTOS */
app.put("/productos/:id",(req,res)=>{

const id = req.params.id;

const {nombre,descripcion,precio,stock,imagen_url} = req.body;

const values = [nombre, descripcion, precio, stock];
let sql = `
UPDATE productos
SET nombre=?, descripcion=?, precio=?, stock=?
`;

if (typeof imagen_url !== "undefined") {
    sql += `, imagen_url=?`;
    values.push(imagen_url);
}

sql += `
WHERE id_producto=?
`;

values.push(id);

db.query(sql, values,(err,result)=>{

if(err){
console.log(err);
res.json({mensaje:"Error al actualizar"});
}else{
res.json({mensaje:"Producto actualizado"});
}

});

});

async function verificarAdmin(req, res, next) {
    try {
        const adminId = req.header("x-admin-id");
        if (!adminId) return res.status(401).json({ mensaje: "No autorizado" });

        const [rows] = await db.promise().query("SELECT rol FROM clientes WHERE id_cliente = ?", [adminId]);
        if (!rows || rows.length === 0 || rows[0].rol !== "admin") {
            return res.status(403).json({ mensaje: "Acceso denegado" });
        }
        next();
    } catch (err) {
        console.error("Error verificando admin:", err);
        res.status(500).json({ mensaje: "Error en el servidor" });
    }
}

app.get("/tienda/categorias", (req, res) => {
    db.query("SELECT id_categoria, nombre FROM categorias ORDER BY nombre ASC", (err, result) => {
        if (err) return res.status(500).json({ mensaje: "Error al obtener categorías" });
        res.json(result);
    });
});

app.get("/tienda/productos", (req, res) => {
    const sql = `
        SELECT 
            p.id_producto, p.nombre, p.descripcion, p.precio, p.stock, p.id_categoria,
            p.imagen_url, p.tienda_descripcion, p.tienda_visible,
            c.nombre AS categoria_nombre
        FROM productos p
        LEFT JOIN categorias c ON p.id_categoria = c.id_categoria
        WHERE p.activo = TRUE AND (p.tienda_visible IS NULL OR p.tienda_visible = 1)
        ORDER BY p.nombre ASC
    `;
    db.query(sql, (err, result) => {
        if (err) return res.status(500).json({ mensaje: "Error al obtener productos tienda" });
        res.json(result);
    });
});

app.get("/tienda/secciones", async (req, res) => {
    try {
        const [rows] = await db.promise().query(`
            SELECT 
                s.id_seccion, s.nombre, s.slug, s.tipo, s.visible, s.orden, s.es_categoria,
                i.id_item, i.orden AS item_orden, i.etiqueta, i.precio_oferta,
                p.id_producto, p.nombre AS producto_nombre, p.precio AS producto_precio,
                p.imagen_url, p.tienda_descripcion, p.descripcion AS producto_descripcion
            FROM tienda_secciones s
            LEFT JOIN tienda_seccion_items i ON i.id_seccion = s.id_seccion
            LEFT JOIN productos p ON p.id_producto = i.id_producto
            WHERE s.visible = 1
            ORDER BY s.orden ASC, i.orden ASC
        `);

        const map = new Map();
        for (const r of rows) {
            if (!map.has(r.id_seccion)) {
                map.set(r.id_seccion, {
                    id_seccion: r.id_seccion,
                    nombre: r.nombre,
                    slug: r.slug,
                    tipo: r.tipo,
                    visible: r.visible,
                    orden: r.orden,
                    es_categoria: r.es_categoria,
                    items: []
                });
            }
            if (r.id_item) {
                map.get(r.id_seccion).items.push({
                    id_item: r.id_item,
                    orden: r.item_orden,
                    etiqueta: r.etiqueta,
                    precio_oferta: r.precio_oferta,
                    id_producto: r.id_producto,
                    nombre: r.producto_nombre,
                    precio: r.producto_precio,
                    imagen_url: r.imagen_url,
                    descripcion: r.tienda_descripcion || r.producto_descripcion
                });
            }
        }
        res.json(Array.from(map.values()));
    } catch (err) {
        console.error("Error al obtener secciones:", err);
        res.status(500).json({ mensaje: "Error al obtener secciones" });
    }
});

app.get("/tienda/admin/secciones", verificarAdmin, async (req, res) => {
    try {
        const [rows] = await db.promise().query(`
            SELECT 
                s.id_seccion, s.nombre, s.slug, s.tipo, s.visible, s.orden, s.es_categoria,
                i.id_item, i.orden AS item_orden, i.etiqueta, i.precio_oferta,
                p.id_producto, p.nombre AS producto_nombre, p.precio AS producto_precio,
                p.imagen_url, p.tienda_descripcion, p.descripcion AS producto_descripcion
            FROM tienda_secciones s
            LEFT JOIN tienda_seccion_items i ON i.id_seccion = s.id_seccion
            LEFT JOIN productos p ON p.id_producto = i.id_producto
            ORDER BY s.orden ASC, i.orden ASC
        `);

        const map = new Map();
        for (const r of rows) {
            if (!map.has(r.id_seccion)) {
                map.set(r.id_seccion, {
                    id_seccion: r.id_seccion,
                    nombre: r.nombre,
                    slug: r.slug,
                    tipo: r.tipo,
                    visible: r.visible,
                    orden: r.orden,
                    es_categoria: r.es_categoria,
                    items: []
                });
            }
            if (r.id_item) {
                map.get(r.id_seccion).items.push({
                    id_item: r.id_item,
                    orden: r.item_orden,
                    etiqueta: r.etiqueta,
                    precio_oferta: r.precio_oferta,
                    id_producto: r.id_producto,
                    nombre: r.producto_nombre,
                    precio: r.producto_precio,
                    imagen_url: r.imagen_url,
                    descripcion: r.tienda_descripcion || r.producto_descripcion
                });
            }
        }
        res.json(Array.from(map.values()));
    } catch (err) {
        console.error("Error al obtener secciones admin:", err);
        res.status(500).json({ mensaje: "Error al obtener secciones" });
    }
});

app.post("/tienda/admin/secciones", verificarAdmin, async (req, res) => {
    const { nombre, slug, tipo, visible, orden, es_categoria } = req.body;
    try {
        await db.promise().query(
            "INSERT INTO tienda_secciones (nombre, slug, tipo, visible, orden, es_categoria) VALUES (?, ?, ?, ?, ?, ?)",
            [nombre, slug, tipo || "carrusel", visible ? 1 : 0, Number(orden || 0), es_categoria ? 1 : 0]
        );
        res.json({ mensaje: "Sección creada" });
    } catch (err) {
        console.error("Error creando sección:", err);
        res.status(500).json({ mensaje: "Error al crear sección" });
    }
});

app.put("/tienda/admin/secciones/:id", verificarAdmin, async (req, res) => {
    const { id } = req.params;
    const { nombre, tipo, visible, orden, es_categoria } = req.body;
    try {
        await db.promise().query(
            "UPDATE tienda_secciones SET nombre = ?, tipo = ?, visible = ?, orden = ?, es_categoria = ? WHERE id_seccion = ?",
            [nombre, tipo || "carrusel", visible ? 1 : 0, Number(orden || 0), es_categoria ? 1 : 0, id]
        );
        res.json({ mensaje: "Sección actualizada" });
    } catch (err) {
        console.error("Error actualizando sección:", err);
        res.status(500).json({ mensaje: "Error al actualizar sección" });
    }
});

app.post("/tienda/admin/secciones/:id/items", verificarAdmin, async (req, res) => {
    const { id } = req.params;
    const { id_producto, orden, etiqueta, precio_oferta } = req.body;
    try {
        await db.promise().query(
            "INSERT INTO tienda_seccion_items (id_seccion, id_producto, orden, etiqueta, precio_oferta) VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE orden=VALUES(orden), etiqueta=VALUES(etiqueta), precio_oferta=VALUES(precio_oferta)",
            [id, id_producto, Number(orden || 0), etiqueta || null, precio_oferta || null]
        );
        res.json({ mensaje: "Producto agregado a sección" });
    } catch (err) {
        console.error("Error agregando item:", err);
        res.status(500).json({ mensaje: "Error al agregar item" });
    }
});

app.put("/tienda/admin/items/:id", verificarAdmin, async (req, res) => {
    const { id } = req.params;
    const { orden, etiqueta, precio_oferta } = req.body;
    try {
        await db.promise().query(
            "UPDATE tienda_seccion_items SET orden = ?, etiqueta = ?, precio_oferta = ? WHERE id_item = ?",
            [Number(orden || 0), etiqueta || null, precio_oferta || null, id]
        );
        res.json({ mensaje: "Item actualizado" });
    } catch (err) {
        console.error("Error actualizando item:", err);
        res.status(500).json({ mensaje: "Error al actualizar item" });
    }
});

app.delete("/tienda/admin/items/:id", verificarAdmin, async (req, res) => {
    const { id } = req.params;
    try {
        await db.promise().query("DELETE FROM tienda_seccion_items WHERE id_item = ?", [id]);
        res.json({ mensaje: "Item eliminado" });
    } catch (err) {
        console.error("Error eliminando item:", err);
        res.status(500).json({ mensaje: "Error al eliminar item" });
    }
});

app.put("/tienda/admin/productos/:id", verificarAdmin, async (req, res) => {
    const { id } = req.params;
    const { imagen_url, tienda_descripcion, tienda_visible } = req.body;
    const sets = [];
    const values = [];

    if (typeof imagen_url !== "undefined") {
        sets.push("imagen_url = ?");
        values.push(imagen_url || null);
    }
    if (typeof tienda_descripcion !== "undefined") {
        sets.push("tienda_descripcion = ?");
        values.push(tienda_descripcion || null);
    }
    if (typeof tienda_visible !== "undefined") {
        sets.push("tienda_visible = ?");
        values.push(tienda_visible ? 1 : 0);
    }

    if (sets.length === 0) return res.json({ mensaje: "Sin cambios" });

    values.push(id);
    try {
        await db.promise().query(`UPDATE productos SET ${sets.join(", ")} WHERE id_producto = ?`, values);
        res.json({ mensaje: "Producto tienda actualizado" });
    } catch (err) {
        console.error("Error actualizando producto tienda:", err);
        res.status(500).json({ mensaje: "Error al actualizar producto tienda" });
    }
});

/* REGISTRAR ENCUESTA */
app.post("/encuestas", (req, res) => {
    const { 
        edad, ocupacion, administra_negocio, control_inventario, 
        problemas_inventario, detalle_problemas, conoce_ia, 
        interes_ia, usaria_ia, pago_mensual 
    } = req.body;

    const sql = `
        INSERT INTO encuestas 
        (edad, ocupacion, administra_negocio, control_inventario, problemas_inventario, detalle_problemas, conoce_ia, interes_ia, usaria_ia, pago_mensual)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    db.query(sql, [
        edad, ocupacion, administra_negocio, control_inventario, 
        problemas_inventario, JSON.stringify(detalle_problemas), conoce_ia, 
        JSON.stringify(interes_ia), usaria_ia, pago_mensual
    ], (err, result) => {
        if (err) {
            console.error("Error al guardar encuesta:", err);
            return res.status(500).json({ mensaje: "Error al guardar la encuesta" });
        }
        res.json({ mensaje: "Encuesta guardada con éxito", id: result.insertId });
    });
});

/* LOGIN */

app.post("/login",(req,res)=>{

    const {usuario,password} = req.body;
    const usuarioFinal = (usuario || "").trim();
    const passwordFinal = (password || "").trim();

    const sql = `
    SELECT * FROM usuarios
    WHERE usuario = ?
    AND contraseña = SHA2(?,256)
    `;

    db.query(sql,[usuarioFinal,passwordFinal],(err,result)=>{

        if(err){
            console.log(err);
            return res.status(500).send(err);
        }

        if(result.length > 0){

            res.json({
                login:true,
                usuario: result[0].usuario
            });

        }else{

            res.json({
                login:false,
                mensaje:"Usuario o contraseña incorrectos"
            });

        }

    });

});

/* VER PRODUCTOS */
app.get("/productos", (req, res) => {
    db.query("SELECT * FROM productos WHERE activo = TRUE", (err, result) => {
        if (err) {
            res.status(500).send(err);
        } else {
            res.json(result);
        }
    });
});

/* AGREGAR PRODUCTO */

app.post("/productos",(req,res)=>{

const {nombre,descripcion,precio,stock,imagen_url} = req.body;

const sql = `
INSERT INTO productos (nombre, descripcion, precio, stock, imagen_url)
VALUES (?, ?, ?, ?, ?)
`;

db.query(sql,[nombre,descripcion,precio,stock,imagen_url],(err,result)=>{

if(err){
console.log(err);
return res.status(500).send(err);
}

res.json({
mensaje:"Producto agregado correctamente"
});

});

});
/* ELIMINAR PRODUCTO */
app.delete("/productos/:id", (req, res) => {
    const id = req.params.id;

    // Primero intentamos borrar físicamente
    const sqlDelete = "DELETE FROM productos WHERE id_producto = ?";

    db.query(sqlDelete, [id], (err, result) => {
        if (err) {
            // Si el error es por restricción de llave foránea (ER_ROW_IS_REFERENCED)
            if (err.errno === 1451) {
                console.log(`⚠️ Producto ${id} tiene ventas. Aplicando borrado lógico.`);
                // Cambiamos a borrado lógico (desactivar el producto)
                const sqlUpdate = "UPDATE productos SET activo = FALSE WHERE id_producto = ?";
                db.query(sqlUpdate, [id], (err2, result2) => {
                    if (err2) {
                        return res.status(500).json({ mensaje: "Error al desactivar el producto" });
                    }
                    return res.json({ 
                        mensaje: "El producto no se puede eliminar porque tiene ventas asociadas, pero ha sido desactivado del catálogo." 
                    });
                });
            } else {
                console.log("❌ Error al eliminar producto:", err);
                res.status(500).json({ mensaje: "Error interno al intentar eliminar" });
            }
        } else {
            res.json({ mensaje: "Producto eliminado correctamente de la base de datos" });
        }
    });
});

/* BUSCAR PRODUCTOS POR NOMBRE */
app.get("/productos/buscar", (req, res) => {
    const nombre = req.query.nombre || "";
    const sql = "SELECT * FROM productos WHERE nombre LIKE ? AND activo = TRUE LIMIT 10";
    db.query(sql, [`%${nombre}%`], (err, result) => {
        if (err) {
            console.log(err);
            res.status(500).send(err);
        } else {
            res.json(result);
        }
    });
});

/* REPARACIONES */

// Listar reparaciones con paginación y búsqueda (cliente o código)
app.get("/reparaciones", async (req, res) => {
    const search = (req.query.search || "").trim();
    const page = Math.max(parseInt(req.query.page || "1", 10), 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit || "10", 10), 1), 50);
    const offset = (page - 1) * limit;

    const whereParts = [];
    const params = [];

    if (search) {
        whereParts.push("(r.cliente LIKE ? OR r.codigo LIKE ? OR CAST(r.id_reparacion AS CHAR) LIKE ?)");
        params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    const whereSql = whereParts.length ? `WHERE ${whereParts.join(" AND ")}` : "";

    try {
        const [[countRow]] = await db.promise().query(
            `SELECT COUNT(*) as total FROM reparaciones r ${whereSql}`,
            params
        );

        const [rows] = await db.promise().query(
            `
            SELECT 
                r.*,
                COALESCE(r.codigo, CONCAT('REP-', LPAD(r.id_reparacion, 6, '0'))) as codigo
            FROM reparaciones r
            ${whereSql}
            ORDER BY r.fecha_ingreso DESC
            LIMIT ? OFFSET ?
            `,
            [...params, limit, offset]
        );

        res.json({ data: rows, total: countRow.total, page, limit });
    } catch (err) {
        console.error("Error listando reparaciones:", err);
        res.status(500).json({ mensaje: "Error al obtener reparaciones" });
    }
});

// Obtener detalle de una reparación
app.get("/reparaciones/:id", async (req, res) => {
    const { id } = req.params;
    try {
        const [rows] = await db.promise().query(
            `
            SELECT 
                r.*,
                COALESCE(r.codigo, CONCAT('REP-', LPAD(r.id_reparacion, 6, '0'))) as codigo
            FROM reparaciones r
            WHERE r.id_reparacion = ?
            `,
            [id]
        );
        if (!rows || rows.length === 0) return res.status(404).json({ mensaje: "Reparación no encontrada" });
        res.json(rows[0]);
    } catch (err) {
        console.error("Error obteniendo reparación:", err);
        res.status(500).json({ mensaje: "Error al obtener reparación" });
    }
});

// Registrar una reparación
app.post("/reparaciones", async (req, res) => {
    const {
        cliente,
        telefono,
        fecha_ingreso,
        estado,
        descripcion,
        tipo_bicicleta,
        marca,
        color,
        observaciones
    } = req.body;

    if (!cliente || !telefono || !descripcion || !tipo_bicicleta || !marca || !color) {
        return res.status(400).json({ mensaje: "Faltan campos requeridos" });
    }

    const estadoFinal = estado || "recibido";

    try {
        const [result] = await db.promise().query(
            `
            INSERT INTO reparaciones 
                (cliente, telefono, descripcion, estado, fecha_ingreso, tipo_bicicleta, marca, color, observaciones)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            `,
            [
                cliente,
                telefono,
                descripcion,
                estadoFinal,
                fecha_ingreso ? new Date(fecha_ingreso) : new Date(),
                tipo_bicicleta,
                marca,
                color,
                observaciones || null
            ]
        );

        const id = result.insertId;
        const codigo = `REP-${String(id).padStart(6, "0")}`;

        await db.promise().query("UPDATE reparaciones SET codigo = ? WHERE id_reparacion = ? AND (codigo IS NULL OR codigo = '')", [codigo, id]);

        const [rows] = await db.promise().query(
            `
            SELECT 
                r.*,
                COALESCE(r.codigo, CONCAT('REP-', LPAD(r.id_reparacion, 6, '0'))) as codigo
            FROM reparaciones r
            WHERE r.id_reparacion = ?
            `,
            [id]
        );

        res.json({ mensaje: "Reparación registrada", reparacion: rows[0] });
    } catch (err) {
        console.error("Error creando reparación:", err);
        res.status(500).json({ mensaje: "Error al registrar reparación" });
    }
});

// Marcar una reparación como entregada (asigna fecha_entrega automáticamente)
app.put("/reparaciones/:id/entregar", async (req, res) => {
    const { id } = req.params;
    try {
        await db.promise().query(
            `
            UPDATE reparaciones
            SET estado = 'entregado',
                fecha_entrega = COALESCE(fecha_entrega, NOW())
            WHERE id_reparacion = ?
            `,
            [id]
        );
        res.json({ mensaje: "Reparación marcada como entregada" });
    } catch (err) {
        console.error("Error entregando reparación:", err);
        res.status(500).json({ mensaje: "Error al marcar como entregada" });
    }
});

/* REGISTRAR VENTA (TRANSACCIONAL) */
app.post("/ventas", (req, res) => {
    console.log("📥 Nueva venta recibida:", req.body);
    const { metodo_pago, total, subtotal, iva, items, cliente } = req.body;
    const nombreCliente = cliente || "Cliente de contado";

    if (!items || items.length === 0) {
        console.log("❌ Error: Carrito vacío");
        return res.status(400).json({ mensaje: "El carrito está vacío" });
    }

    db.beginTransaction((err) => {
        if (err) {
            console.log("❌ Error al iniciar transacción:", err);
            return res.status(500).json({ mensaje: "Error al iniciar transacción" });
        }

        const sqlVenta = "INSERT INTO ventas (metodo_pago, subtotal, iva, total, cliente) VALUES (?, ?, ?, ?, ?)";
        db.query(sqlVenta, [metodo_pago, subtotal, iva, total, nombreCliente], (err, result) => {
            if (err) {
                return db.rollback(() => {
                    console.log("❌ Error en INSERT INTO ventas:", err);
                    res.status(500).json({ mensaje: "Error al registrar cabecera de venta" });
                });
            }

            const idVenta = result.insertId;
            console.log("✅ Venta registrada con ID:", idVenta);

            const sqlDetalle = "INSERT INTO detalle_venta (id_venta, id_producto, descripcion, precio, cantidad, subtotal) VALUES ?";
            const values = items.map(item => [
                idVenta,
                item.id_producto || null,
                item.descripcion || null,
                item.precio,
                item.cantidad,
                item.subtotal
            ]);

            db.query(sqlDetalle, [values], (err, resultDetalle) => {
                if (err) {
                    return db.rollback(() => {
                        console.log("❌ Error en INSERT INTO detalle_venta:", err);
                        res.status(500).json({ mensaje: "Error al registrar detalle de venta" });
                    });
                }

                console.log("✅ Detalles registrados:", resultDetalle.affectedRows, "filas");

                db.commit((err) => {
                    if (err) {
                        return db.rollback(() => {
                            console.log("❌ Error en commit:", err);
                            res.status(500).json({ mensaje: "Error al confirmar venta" });
                        });
                    }
                    console.log("🎉 Venta finalizada con éxito");
                    res.json({ 
                        mensaje: "Venta registrada con éxito", 
                        id_venta: idVenta,
                        cliente: nombreCliente 
                    });
                });
            });
        });
    });
});

/* OBTENER HISTORIAL DE VENTAS CON FILTRO DE FECHA */
app.get("/ventas", (req, res) => {
    const { inicio, fin } = req.query;
    console.log("🔍 Consultando reporte:", { inicio, fin });
    
    let sql = "SELECT * FROM ventas";
    let params = [];

    if (inicio && fin) {
        // Aseguramos que el formato sea YYYY-MM-DD
        sql += " WHERE DATE(fecha) BETWEEN ? AND ?";
        params = [inicio, fin];
    }

    sql += " ORDER BY fecha DESC";

    db.query(sql, params, (err, result) => {
        if (err) {
            console.log("❌ Error en reporte:", err);
            res.status(500).send(err);
        } else {
            console.log("✅ Ventas encontradas:", result.length);
            res.json(result);
        }
    });
});

/* ANULAR VENTA */
app.put("/ventas/anular/:id", (req, res) => {
    const id = req.params.id;
    
    db.beginTransaction((err) => {
        if (err) return res.status(500).json({ mensaje: "Error al iniciar transacción" });

        // 1. Marcar la venta como anulada (asumiendo que añadiremos la columna o usaremos un estado)
        // Por ahora, para no complicar la DB, podemos simplemente borrarla o mejor, 
        // lo ideal es tener una columna 'estado'. Vamos a añadirla con una migración rápida.
        const sqlAnular = "UPDATE ventas SET estado = 'anulada' WHERE id_venta = ?";
        
        db.query(sqlAnular, [id], (err, result) => {
            if (err) {
                return db.rollback(() => {
                    // Si la columna no existe, intentamos borrarla como alternativa temporal
                    const sqlDelete = "DELETE FROM ventas WHERE id_venta = ?";
                    db.query(sqlDelete, [id], (err2) => {
                        if (err2) return res.status(500).json({ mensaje: "Error al anular" });
                        db.commit(() => res.json({ mensaje: "Venta eliminada correctamente" }));
                    });
                });
            }
            db.commit(() => res.json({ mensaje: "Venta anulada correctamente" }));
        });
    });
});

/* OBTENER DETALLE DE UNA VENTA ESPECÍFICA */
app.get("/ventas/:id", (req, res) => {
    const id = req.params.id;
    console.log(`🔍 Intentando cargar factura ID: "${id}" (tipo: ${typeof id})`);
    
    if (!id || id === "undefined") {
        console.log("❌ ID de venta no válido recibido");
        return res.status(400).json({ mensaje: "ID de venta no válido" });
    }

    const sqlVenta = "SELECT * FROM ventas WHERE id_venta = ?";
    const sqlDetalle = `
        SELECT dv.*, p.nombre as producto_nombre 
        FROM detalle_venta dv 
        LEFT JOIN productos p ON dv.id_producto = p.id_producto 
        WHERE dv.id_venta = ?
    `;

    db.query(sqlVenta, [id], (err, ventaResult) => {
        if (err) {
            console.log("❌ Error SQL Venta:", err);
            return res.status(500).json({ mensaje: "Error en la base de datos", error: err.sqlMessage });
        }
        
        if (ventaResult.length === 0) {
            console.log(`⚠️ Venta #${id} no encontrada en la base de datos`);
            return res.status(404).json({ mensaje: `La venta #${id} no existe` });
        }

        db.query(sqlDetalle, [id], (err2, detalleResult) => {
            if (err2) {
                console.log("❌ Error SQL Detalle:", err2);
                return res.status(500).json({ 
                    mensaje: "Error al cargar los detalles", 
                    error: err2.sqlMessage || err2.toString() 
                });
            }
            
            console.log(`✅ Factura ${id} cargada con ${detalleResult.length} items`);
            res.json({
                ...ventaResult[0],
                items: detalleResult
            });
        });
    });
});

/* OBTENER ESTADÍSTICAS PARA EL DASHBOARD */
app.get("/dashboard/stats", (req, res) => {
    // Usar la fecha de Costa Rica (UTC-6)
    const sqlVentasHoy = "SELECT COUNT(*) as totalVentas, SUM(total) as ingresosHoy FROM ventas WHERE DATE(fecha) = DATE(SUBTIME(NOW(), '06:00:00')) AND estado != 'anulada'";
    const sqlStockBajo = "SELECT COUNT(*) as productosBajos FROM productos WHERE stock < 5";
    const sqlPedidosOnline = "SELECT COUNT(*) as pedidosPendientes FROM pedidos WHERE estado = 'pendiente'";

    db.query(sqlVentasHoy, (err, ventasResult) => {
        if (err) {
            console.log("❌ Error en stats ventas:", err);
            return res.status(500).json({ mensaje: "Error al obtener estadísticas" });
        }

        db.query(sqlStockBajo, (err2, stockResult) => {
            if (err2) {
                console.log("❌ Error en stats stock:", err2);
                return res.status(500).json({ mensaje: "Error al obtener estadísticas de stock" });
            }

            db.query(sqlPedidosOnline, (err3, pedidosResult) => {
                if (err3) {
                    console.log("❌ Error en stats pedidos:", err3);
                    return res.status(500).json({ mensaje: "Error al obtener estadísticas de pedidos" });
                }

                res.json({
                    ingresosHoy: ventasResult[0].ingresosHoy || 0,
                    totalVentas: ventasResult[0].totalVentas || 0,
                    productosBajos: stockResult[0].productosBajos || 0,
                    pedidosPendientes: pedidosResult[0].pedidosPendientes || 0
                });
            });
        });
    });
});

/* --- E-COMMERCE: CLIENTES --- */

app.post("/clientes/registro", (req, res) => {
    const { nombre, email, password, telefono } = req.body;
    // Asegurarse de que los nombres de los campos coincidan con el SQL
    const sql = "INSERT INTO clientes (nombre, email, password, telefono) VALUES (?, ?, SHA2(?, 256), ?)";
    
    db.query(sql, [nombre, email, password, telefono], (err, result) => {
        if (err) {
            console.error("Error en registro:", err);
            if (err.code === 'ER_DUP_ENTRY') return res.status(400).json({ mensaje: "El correo ya está registrado" });
            return res.status(500).json({ mensaje: "Error al registrar cliente" });
        }
        res.json({ mensaje: "Cliente registrado con éxito", id: result.insertId });
    });
});

app.post("/clientes/login", (req, res) => {
    const { email, password } = req.body;
    const sql = "SELECT id_cliente, nombre, email, telefono, direccion, rol FROM clientes WHERE email = ? AND password = SHA2(?, 256)";
    
    db.query(sql, [email, password], (err, result) => {
        if (err) return res.status(500).json({ mensaje: "Error en el servidor" });
        if (result.length > 0) {
            res.json({ login: true, cliente: result[0] });
        } else {
            res.json({ login: false, mensaje: "Credenciales incorrectas" });
        }
    });
});

app.put("/clientes/perfil/:id", (req, res) => {
    const { id } = req.params;
    const { nombre, email, telefono, direccion } = req.body;
    const sql = "UPDATE clientes SET nombre = ?, email = ?, telefono = ?, direccion = ? WHERE id_cliente = ?";
    
    db.query(sql, [nombre, email, telefono, direccion, id], (err, result) => {
        if (err) return res.status(500).json({ mensaje: "Error al actualizar perfil" });
        res.json({ mensaje: "Perfil actualizado correctamente" });
    });
});

/* --- E-COMMERCE: PEDIDOS --- */

app.post("/pedidos", (req, res) => {
    console.log("📦 Recibiendo nuevo pedido:", req.body);
    const { id_cliente, total, metodo_pago, items, direccion, email_facturacion } = req.body;

    db.beginTransaction((err) => {
        if (err) return res.status(500).json({ mensaje: "Error de transacción" });

        // 1. Crear el pedido con el email de facturación
        const sqlPedido = "INSERT INTO pedidos (id_cliente, total, metodo_pago, email_facturacion) VALUES (?, ?, ?, ?)";
        db.query(sqlPedido, [id_cliente, total, metodo_pago, email_facturacion], (err, result) => {
            if (err) return db.rollback(() => res.status(500).json({ mensaje: "Error al crear pedido" }));

            const idPedido = result.insertId;

            // 2. Insertar detalles
            const sqlDetalle = "INSERT INTO detalle_pedido (id_pedido, id_producto, precio, cantidad, subtotal) VALUES ?";
            const values = items.map(item => [idPedido, item.id_producto, item.precio, item.cantidad, item.subtotal]);

            db.query(sqlDetalle, [values], (err, resultDetalle) => {
                if (err) return db.rollback(() => res.status(500).json({ mensaje: "Error en detalles" }));

                // 3. Actualizar la dirección del cliente para futuros pedidos si se proporcionó una nueva
                if (direccion) {
                    const sqlDir = "UPDATE clientes SET direccion = ? WHERE id_cliente = ?";
                    db.query(sqlDir, [direccion, id_cliente], (err) => {
                        if (err) console.error("Error actualizando dirección:", err);
                    });
                }

                db.commit((err) => {
                    if (err) return db.rollback(() => res.status(500).json({ mensaje: "Error en commit" }));
                    res.json({ mensaje: "Pedido realizado con éxito", id_pedido: idPedido });
                });
            });
        });
    });
});

// Listar pedidos para el ADMIN con sus items
app.get("/pedidos", (req, res) => {
    const sql = `
        SELECT p.*, c.nombre as cliente_nombre, c.telefono as cliente_telefono, c.direccion as cliente_direccion,
        (SELECT JSON_ARRAYAGG(
            JSON_OBJECT(
                'nombre', pr.nombre,
                'cantidad', dp.cantidad,
                'precio', dp.precio
            )
        ) FROM detalle_pedido dp 
          JOIN productos pr ON dp.id_producto = pr.id_producto 
          WHERE dp.id_pedido = p.id_pedido) as items
        FROM pedidos p 
        JOIN clientes c ON p.id_cliente = c.id_cliente 
        WHERE p.oculto_admin = 0
        ORDER BY p.fecha DESC
    `;
    db.query(sql, (err, result) => {
        if (err) {
            console.error("Error al obtener pedidos:", err);
            return res.status(500).json({ mensaje: "Error al obtener pedidos" });
        }
        
        // Convertir strings de JSON a objetos de JS si MySQL no lo hizo automáticamente
        const finalResult = result.map(p => ({
            ...p,
            items: typeof p.items === 'string' ? JSON.parse(p.items) : (p.items || [])
        }));
        
        res.json(finalResult);
    });
});

// Actualizar estado de pedido (Admin)
app.put("/pedidos/:id", (req, res) => {
    const { estado } = req.body;
    const { id } = req.params;
    const sql = "UPDATE pedidos SET estado = ? WHERE id_pedido = ?";
    
    db.query(sql, [estado, id], (err, result) => {
        if (err) return res.status(500).json({ mensaje: "Error al actualizar estado" });
        res.json({ mensaje: "Estado actualizado" });
    });
});

// Obtener pedidos de un cliente específico
app.get("/clientes/:id/pedidos", (req, res) => {
    const { id } = req.params;
    const sql = "SELECT * FROM pedidos WHERE id_cliente = ? ORDER BY fecha DESC";
    db.query(sql, [id], (err, result) => {
        if (err) return res.status(500).json({ mensaje: "Error al obtener tus pedidos" });
        res.json(result);
    });
});

// Eliminar pedido (Admin): En realidad solo lo oculta del panel admin para que el cliente lo siga viendo
app.delete("/pedidos/:id", (req, res) => {
    const { id } = req.params;
    
    // En lugar de borrar físicamente, activamos la bandera 'oculto_admin'
    const sql = "UPDATE pedidos SET oculto_admin = 1 WHERE id_pedido = ?";
    
    db.query(sql, [id], (err, result) => {
        if (err) return res.status(500).json({ mensaje: "Error al ocultar pedido" });
        res.json({ mensaje: "Pedido archivado/ocultado correctamente para el administrador" });
    });
});

// Facturar Pedido (Admin): Convierte pedido en venta oficial
app.post("/pedidos/:id/facturar", async (req, res) => {
    const { id } = req.params;
    const { notas } = req.body; 

    console.log(`🧾 Iniciando facturación para Pedido #${id}. Notas recibidas:`, notas);

    try {
        // 1. Obtener datos del pedido
        const [pedido] = await db.promise().query("SELECT * FROM pedidos WHERE id_pedido = ?", [id]);
        if (pedido.length === 0) return res.status(404).json({ mensaje: "Pedido no encontrado" });

        // VALIDACIÓN: Evitar facturación duplicada
        if (pedido[0].id_venta) {
            return res.status(400).json({ 
                mensaje: "Este pedido ya ha sido facturado", 
                id_venta: pedido[0].id_venta 
            });
        }
        
        const [items] = await db.promise().query(`
            SELECT dp.*, p.nombre as descripcion 
            FROM detalle_pedido dp 
            JOIN productos p ON dp.id_producto = p.id_producto 
            WHERE dp.id_pedido = ?
        `, [id]);
        
        const [cliente] = await db.promise().query("SELECT nombre FROM clientes WHERE id_cliente = ?", [pedido[0].id_cliente]);

        // Mapear método de pago para que coincida con el ENUM de la tabla 'ventas'
        let metodoPagoVenta = pedido[0].metodo_pago === 'sinpe_movil' ? 'sinpe' : pedido[0].metodo_pago;
        if (!['efectivo', 'tarjeta', 'sinpe'].includes(metodoPagoVenta)) {
            metodoPagoVenta = 'tarjeta'; // Valor por defecto seguro
        }

        const total = parseFloat(pedido[0].total);
        const subtotal = total / 1.13; // Asumiendo IVA 13% incluido
        const iva = total - subtotal;

        // Usaremos una conexión del pool para asegurar que la transacción sea atómica y use la misma conexión
        const connection = db.promise();

        try {
            await connection.query("START TRANSACTION");

            // 2. Insertar en la tabla 'ventas' (oficial) con todas las columnas requeridas e incluir notas
            const sqlVenta = "INSERT INTO ventas (cliente, total, subtotal, iva, metodo_pago, estado, notas) VALUES (?, ?, ?, ?, ?, 'activa', ?)";
            const [resultVenta] = await connection.query(sqlVenta, [
                cliente[0].nombre, 
                total, 
                subtotal, 
                iva, 
                metodoPagoVenta,
                notas || null
            ]);
            const idVenta = resultVenta.insertId;

            console.log(`✅ Venta #${idVenta} insertada con notas:`, notas);

            // 3. Insertar detalles en 'detalle_venta' incluyendo la descripción
            const sqlDetalleVenta = "INSERT INTO detalle_venta (id_venta, id_producto, descripcion, cantidad, precio, subtotal) VALUES ?";
            const valuesVenta = items.map(i => [
                idVenta, 
                i.id_producto, 
                i.descripcion, 
                i.cantidad, 
                i.precio, 
                i.subtotal
            ]);
            await connection.query(sqlDetalleVenta, [valuesVenta]);

            // 4. Marcar pedido como facturado vinculando el id_venta y cambiar estado a 'confirmado' o 'entregado'
            // Solo cambiamos a entregado si el usuario no prefiere gestionarlo manualmente después
            await connection.query("UPDATE pedidos SET id_venta = ?, estado = 'confirmado' WHERE id_pedido = ?", [idVenta, id]);

            await connection.query("COMMIT");

            // 5. ENVIAR FACTURA POR CORREO AUTOMÁTICAMENTE
            let envioExitoso = false;
            if (pedido[0].email_facturacion) {
                try {
                    console.log(`📧 Enviando factura #${idVenta} a ${pedido[0].email_facturacion}...`);
                    await generarYEnviarFactura(idVenta, pedido[0].email_facturacion);
                    envioExitoso = true;
                } catch (errEmail) {
                    console.error("Error al enviar factura automática:", errEmail);
                }
            }

            res.json({ 
                mensaje: "Pedido facturado con éxito", 
                id_venta: idVenta,
                email_enviado: pedido[0].email_facturacion,
                envio_status: envioExitoso ? "enviado" : "error_o_no_proporcionado"
            });

        } catch (error) {
            await connection.query("ROLLBACK");
            console.error("Error en proceso de facturación:", error);
            res.status(500).json({ mensaje: "Error al procesar facturación", detalle: error.message });
        }

    } catch (error) {
        console.error("Error general en facturar:", error);
        res.status(500).json({ mensaje: "Error en el servidor", error: error.message });
    }
});

/* INICIAR SERVIDOR */

const PORT = process.env.PORT || 3001;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Servidor corriendo en la red local en http://0.0.0.0:${PORT}`);
});
