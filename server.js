require("dotenv").config();
const { mergeSort } = require("./mergesort");
const { dp, greedy } = require("./knapsack");
const express = require("express");
const mysql = require("mysql2/promise");
const app = express();

const db = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: true } : undefined
});

app.use(express.static("public"));
app.use(express.json());

app.get("/menu", async function (req, res) {
  try {
    const [rows] = await db.query("SELECT item_id, item_name, price, emoji FROM menu_item");
    let list = rows.map(r => ({ id: r.item_id, name: r.item_name, price: Number(r.price), emoji: r.emoji }));
    if (req.query.sort === "price") list = mergeSort(list, "price");
    res.json(list);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "res.status(500).json({ error: err.code, message: err.message, host_set: !!process.env.DB_HOST, ssl: process.env.DB_SSL });" });
  }
});

app.post("/order", async function (req, res) {
  const { name, items } = req.body;
  if (!name || !items || Object.keys(items).length === 0) {
    return res.status(400).json({ error: "Name and at least one item required" });
  }

  let conn;
  try {
    conn = await db.getConnection();
    await conn.beginTransaction();

    const [found] = await conn.query("SELECT student_id FROM student WHERE name = ?", [name]);
    let studentId;
    if (found.length > 0) {
      studentId = found[0].student_id;
    } else {
      const [ins] = await conn.query("INSERT INTO student (name) VALUES (?)", [name]);
      studentId = ins.insertId;
    }

    const [order] = await conn.query("INSERT INTO orders (student_id) VALUES (?)", [studentId]);
    const orderId = order.insertId;

    let total = 0;
    for (const id in items) {
      const [rows] = await conn.query("SELECT price FROM menu_item WHERE item_id = ?", [id]);
      if (rows.length === 0) throw new Error("Invalid item " + id);
      const price = Number(rows[0].price);
      await conn.query(
        "INSERT INTO order_item (order_id, item_id, quantity, price_at_order) VALUES (?, ?, ?, ?)",
        [orderId, id, items[id], price]
      );
      total += price * items[id];
    }

    await conn.query("UPDATE orders SET total_amount = ? WHERE order_id = ?", [total, orderId]);
    await conn.commit();
    res.json({ order_id: orderId, total_amount: total });
  } catch (err) {
    if (conn) await conn.rollback();
    console.error(err);
    res.status(500).json({ error: "Could not place order" });
  } finally {
    if (conn) conn.release();
  }
});

app.get("/combo", function (req, res) {
  const budget = Number(req.query.budget);
  if (!budget || budget < 1 || budget > 1000) {
    return res.status(400).json({ error: "Give a budget between 1 and 1000" });
  }
  res.json({ budget: budget, greedy: greedy(budget), dp: dp(budget) });
});

app.get("/report", async function (req, res) {
  try {
    const [daily] = await db.query(
      "SELECT DATE_FORMAT(order_datetime, '%Y-%m-%d') AS day, SUM(total_amount) AS revenue " +
      "FROM orders GROUP BY day ORDER BY day"
    );
    const [top] = await db.query(
      "SELECT m.item_name, SUM(oi.quantity) AS units " +
      "FROM order_item oi JOIN menu_item m ON oi.item_id = m.item_id " +
      "GROUP BY m.item_name ORDER BY units DESC"
    );
    res.json({
      daily: daily.map(r => ({ day: r.day, revenue: Number(r.revenue) })),
      top: top.map(r => ({ name: r.item_name, units: Number(r.units) }))
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.code, message: err.message });
  }
});

app.get("/rules", async function (req, res) {
  try {
    const [[{ total }]] = await db.query("SELECT COUNT(*) AS total FROM orders");
    const [pairs] = await db.query(
      "SELECT x.item_id AS a, y.item_id AS b, COUNT(*) AS c " +
      "FROM order_item x JOIN order_item y " +
      "ON x.order_id = y.order_id AND x.item_id < y.item_id " +
      "GROUP BY x.item_id, y.item_id"
    );
    const [single] = await db.query(
      "SELECT item_id, COUNT(DISTINCT order_id) AS c FROM order_item GROUP BY item_id"
    );
    const [items] = await db.query("SELECT item_id, item_name FROM menu_item");

    const count = {}, names = {};
    single.forEach(r => count[r.item_id] = r.c);
    items.forEach(r => names[r.item_id] = r.item_name);

    const rules = [];
    pairs.forEach(p => {
      const support = p.c / total;
      if (support < 0.05) return;
      [[p.a, p.b], [p.b, p.a]].forEach(([x, y]) => {
        const confidence = p.c / count[x];
        if (confidence >= 0.3) {
          rules.push({ rule: names[x] + " → " + names[y], support, confidence });
        }
      });
    });
    rules.sort((r1, r2) => r2.confidence - r1.confidence);
    res.json(rules);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Rules failed" });
  }
});

app.get("/", function (req, res) {
  res.redirect("/index.html");
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, function () {
  console.log("SkipQ running on port " + PORT);
});