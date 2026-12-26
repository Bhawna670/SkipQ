const students = [
  { name: "n",      orders: 2,  spent: 36 },
  { name: "abc",    orders: 1,  spent: 18 },
  { name: "Aniket", orders: 2,  spent: 94 },
  { name: "g",      orders: 1,  spent: 80 },
  { name: "Rahul",  orders: 39, spent: 3750 },
  { name: "Priya",  orders: 43, spent: 4554 },
  { name: "Aman",   orders: 45, spent: 4388 },
  { name: "Sneha",  orders: 38, spent: 3726 },
  { name: "Vikas",  orders: 35, spent: 3098 },
  { name: "Neha",   orders: 34, spent: 3084 },
  { name: "Karan",  orders: 30, spent: 2678 },
  { name: "Pooja",  orders: 36, spent: 3834 }
];

// Scale both columns to 0-1 so "spent" doesn't dominate "orders"
function scale(key) {
  const vals = students.map(s => s[key]);
  const min = Math.min(...vals), max = Math.max(...vals);
  students.forEach(s => s[key + "_s"] = (s[key] - min) / (max - min));
}
scale("orders");
scale("spent");

const dist = (s, c) =>
  Math.sqrt((s.orders_s - c.o) ** 2 + (s.spent_s - c.p) ** 2);

const k = 2;
// start centres: first student and last student
let centres = [
  { o: students[0].orders_s, p: students[0].spent_s },
  { o: students[11].orders_s, p: students[11].spent_s }
];

for (let round = 1; round <= 10; round++) {
  // step 2: assign each student to the nearest centre
  students.forEach(s => {
    let best = 0;
    for (let i = 1; i < k; i++) {
      if (dist(s, centres[i]) < dist(s, centres[best])) best = i;
    }
    s.cluster = best;
  });

  // step 3: move each centre to the average of its members
  centres = centres.map((c, i) => {
    const members = students.filter(s => s.cluster === i);
    if (members.length === 0) return c;
    return {
      o: members.reduce((t, s) => t + s.orders_s, 0) / members.length,
      p: members.reduce((t, s) => t + s.spent_s, 0) / members.length
    };
  });
}

for (let i = 0; i < k; i++) {
  console.log("Cluster " + i + ":",
    students.filter(s => s.cluster === i).map(s => s.name).join(", "));
}