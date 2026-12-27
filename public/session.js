fetch("/me").then(r => r.json()).then(function (me) {
  if (location.pathname.includes("dashboard") && me.role !== "admin") {
    location.replace("/login.html");
    return;
  }

  const link = document.createElement("a");
  link.style.cssText = "position:fixed;right:16px;bottom:16px;background:#e53935;color:white;padding:10px 16px;border-radius:20px;text-decoration:none;cursor:pointer";
  link.textContent = me.username ? "Logout (" + me.username + ")" : "Login";
  link.onclick = async function () {
    if (me.username) await fetch("/logout", { method: "POST" });
    location.href = "/login.html";
  };
  document.body.appendChild(link);

  const name = document.getElementById("name");
  if (name && me.username) {
    name.value = me.username;
    name.readOnly = true;
  }
});