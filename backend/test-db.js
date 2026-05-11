import mysql from "mysql2";

console.log("🔍 Probando conexión a MySQL...");

const connection = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "",
  database: "encuestas_ai"
});

connection.connect(err => {
  if (err) {
    console.error("❌ Error conectando:", err.message);
    console.error("Código:", err.code);
    process.exit(1);
  }
  
  console.log("✅ Conectado a MySQL");
  
  connection.query("SELECT * FROM surveys", (err, results) => {
    if (err) {
      console.error("❌ Error en SELECT:", err.message);
    } else {
      console.log("✅ Surveys encontrados:", results.length);
      console.log("Datos:", results);
    }
    connection.end();
  });
});