const items = [
  { name: "Samosa", price: 15, value: 6 },
  { name: "Tea",    price: 20, value: 5 },
  { name: "Thali",  price: 60, value: 30 },
  { name: "Maggi",  price: 30, value: 12 },
  { name: "Coffee", price: 25, value: 9 }
];

// Greedy: best value per rupee first
function greedy(budget) {
  const sorted = [...items].sort(function (a, b) {
    return b.value / b.price - a.value / a.price;
  });
  let spent = 0, total = 0;
  const picked = [];
  for (const it of sorted) {
    if (spent + it.price <= budget) {
      spent += it.price;
      total += it.value;
      picked.push(it.name);
    }
  }
  return { picked, spent, total };
}

// DP: 0/1 knapsack (each item used at most once)
function dp(budget) {
  const n = items.length;
  const table = [];
  for (let i = 0; i <= n; i++) table.push(new Array(budget + 1).fill(0));

  for (let i = 1; i <= n; i++) {
    for (let b = 0; b <= budget; b++) {
      table[i][b] = table[i - 1][b];                       // skip item i
      if (items[i - 1].price <= b) {                       // or take it
        const take = items[i - 1].value + table[i - 1][b - items[i - 1].price];
        if (take > table[i][b]) table[i][b] = take;
      }
    }
  }

  // trace back to find which items were chosen
  const picked = [];
  let b = budget;
  for (let i = n; i >= 1; i--) {
    if (table[i][b] !== table[i - 1][b]) {
      picked.push(items[i - 1].name);
      b -= items[i - 1].price;
    }
  }
  return { picked, spent: budget - b, total: table[n][budget] };
}

module.exports = { dp, greedy, items };