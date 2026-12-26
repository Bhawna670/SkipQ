const mysql = require("mysql2/promise");

async function main() {
  const db = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME
    });

  const [rows] = await db.query(
    "SELECT DATE(order_datetime) AS day, SUM(total_amount) AS revenue " +
    "FROM orders GROUP BY DATE(order_datetime) ORDER BY day"
  );

  const y = rows.map(r => Number(r.revenue));
  const x = y.map((_, i) => i + 1);          // day 1, 2, 3 ...
  const n = y.length;

  const mean = arr => arr.reduce((s, v) => s + v, 0) / arr.length;
  const mx = mean(x), my = mean(y);

  let num = 0, den = 0;
  for (let i = 0; i < n; i++) {
    num += (x[i] - mx) * (y[i] - my);
    den += (x[i] - mx) ** 2;
  }
  const b = num / den;        // slope
  const a = my - b * mx;      // intercept

  console.log("Days:", n, "| Mean:", my.toFixed(2));
  console.log("Line: revenue =", a.toFixed(2), "+", b.toFixed(2), "x day");

  for (let d = n + 1; d <= n + 7; d++) {
    console.log("Day", d, "forecast: ₹" + (a + b * d).toFixed(0));
  }
  await db.end();
}

main();