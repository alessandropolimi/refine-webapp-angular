import mysql from "mysql2";

const connection = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "",
  database: "encuestas_ai"
});

connection.connect(err => {
  if (err) {
    console.error("❌ Error de conexión a MySQL:", err);
    process.exit(1);
  } else {
    console.log("✅ Conectado a MySQL");
  }
});

export default connection;