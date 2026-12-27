require("dotenv").config();
const mysql = require("mysql2/promise");

async function main() {
  const local = await mysql.createConnection({
    host: "localhost", user: "root",
    password: process.env.DB_PASSWORD, database: "skipq",
    dateStrings: true
  });
  const cloud = await mysql.createConnection({
    host: process.env.CLOUD_HOST, port: 4000,
    user: process.env.CLOUD_USER, password: process.env.CLOUD_PASSWORD,
    ssl: { rejectUnauthorized: true }
  });

  await cloud.query("CREATE DATABASE IF NOT EXISTS skipq");
  await cloud.query("USE skipq");
  await cloud.query("SET FOREIGN_KEY_CHECKS = 0");

  const [tables] = await local.query("SHOW FULL TABLES WHERE Table_type = 'BASE TABLE'");
  for (const row of tables) {
    const table = Object.values(row)[0];
    const [[info]] = await local.query("SHOW CREATE TABLE ??", [table]);
    await cloud.query("DROP TABLE IF EXISTS ??", [table]);
    await cloud.query(info["Create Table"]);

    const [rows] = await local.query("SELECT * FROM ??", [table]);
    if (rows.length > 0) {
      const columns = Object.keys(rows[0]);
      const values = rows.map(r => columns.map(c => r[c]));
      await cloud.query("INSERT INTO ?? (??) VALUES ?", [table, columns, values]);
    }
    console.log(table, "->", rows.length, "rows");
  }

  await local.end();
  await cloud.end();
  console.log("Done");
}

main().catch(err => {
  console.log("PROBLEM:", err.code, "-", err.message);
  process.exit(1);
});