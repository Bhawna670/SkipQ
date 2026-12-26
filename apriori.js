const mysql = require("mysql2/promise");

async function main() {
  const db = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
  });

  const [[{ total }]] = await db.query("SELECT COUNT(*) AS total FROM orders");
  const [pairs] = await db.query(
    "SELECT a.item_id AS a, b.item_id AS b, COUNT(*) AS c " +
    "FROM order_item x JOIN order_item y " +
    "ON x.order_id = y.order_id AND x.item_id < y.item_id " +
    "JOIN menu_item a ON a.item_id = x.item_id " +
    "JOIN menu_item b ON b.item_id = y.item_id " +
    "GROUP BY a.item_id, b.item_id"
  );
  const [single] = await db.query(
    "SELECT item_id, COUNT(DISTINCT order_id) AS c FROM order_item GROUP BY item_id"
  );
  const count = {};
  single.forEach(r => count[r.item_id] = r.c);

  const minSupport = 0.05, minConfidence = 0.3;

  pairs.forEach(p => {
    const support = p.c / total;
    if (support < minSupport) return;
    [[p.a, p.b], [p.b, p.a]].forEach(([x, y]) => {
      const conf = p.c / count[x];
      if (conf >= minConfidence)
        console.log(`Item ${x} -> Item ${y} | support ${support.toFixed(2)} | confidence ${conf.toFixed(2)}`);
    });
  });
  await db.end();
}
main();