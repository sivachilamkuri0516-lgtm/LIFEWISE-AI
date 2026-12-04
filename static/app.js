const $ = (id) => document.getElementById(id);
const money = (n) => "₹" + Number(n || 0).toLocaleString("en-IN", {minimumFractionDigits:2, maximumFractionDigits:2});
let toastTimer;

function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}
async function api(url, options = {}) {
  const response = await fetch(url, {
    headers: {"Content-Type":"application/json"},
    ...options
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Something went wrong.");
  return data;
}
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
}
function showPage(name) {
  document.querySelectorAll(".page").forEach(p => p.classList.toggle("active", p.id === `page-${name}`));
  document.querySelectorAll(".nav-link").forEach(b => b.classList.toggle("active", b.dataset.page === name));
  const label = document.querySelector(`.nav-link[data-page="${name}"]`);
  $("crumb").textContent = label ? label.textContent.trim() : "Overview";
  $("sidebar").classList.remove("open");
  window.scrollTo({top:0, behavior:"smooth"});
  loadPage(name);
}
document.querySelectorAll("[data-page]").forEach(b => b.addEventListener("click", () => showPage(b.dataset.page)));
document.querySelectorAll("[data-go]").forEach(b => b.addEventListener("click", () => showPage(b.dataset.go)));
$("menuBtn").addEventListener("click", () => $("sidebar").classList.toggle("open"));

async function loadSummary() {
  const s = await api("/api/summary");
  $("statTasks").textContent = `${s.tasks_completed} / ${s.tasks_total}`;
  $("statBalance").textContent = money(s.balance);
  $("statWellness").textContent = s.wellness_logs;
  $("statEco").textContent = s.eco_logs;
  $("incomeTotal").textContent = money(s.income);
  $("expenseTotal").textContent = money(s.expense);
  $("balanceTotal").textContent = money(s.balance);
}
async function loadTasks() {
  const rows = await api("/api/tasks");
  $("taskCount").textContent = `${rows.length} task${rows.length === 1 ? "" : "s"}`;
  $("taskList").innerHTML = rows.length ? rows.map(t => `
    <div class="list-item ${t.done ? "done" : ""}">
      <button class="check-btn ${t.done ? "checked" : ""}" data-toggle-task="${t.id}" aria-label="Toggle task">${t.done ? "✓" : "○"}</button>
      <div class="item-main"><b>${escapeHTML(t.title)}</b><small>${t.due_date ? "Due " + escapeHTML(t.due_date) : "No due date"}</small></div>
      <button class="delete-btn" data-delete-task="${t.id}">Delete</button>
    </div>`).join("") : `<div class="empty-state">No tasks yet. Add your first task.</div>`;
  document.querySelectorAll("[data-toggle-task]").forEach(b => b.addEventListener("click", async () => {
    await api(`/api/tasks/${b.dataset.toggleTask}`, {method:"PATCH", body:"{}"}); loadTasks(); loadSummary();
  }));
  document.querySelectorAll("[data-delete-task]").forEach(b => b.addEventListener("click", async () => {
    await api(`/api/tasks/${b.dataset.deleteTask}`, {method:"DELETE"}); loadTasks(); loadSummary(); toast("Task deleted.");
  }));
}
$("taskForm").addEventListener("submit", async e => {
  e.preventDefault();
  try {
    await api("/api/tasks", {method:"POST", body:JSON.stringify({title:$("taskTitle").value, due_date:$("taskDue").value})});
    $("taskForm").reset(); await loadTasks(); await loadSummary(); toast("Task added.");
  } catch(err) { toast(err.message); }
});

async function loadTransactions() {
  const rows = await api("/api/transactions");
  $("transactionList").innerHTML = rows.length ? rows.map(t => `
    <div class="list-item"><span class="stat-icon ${t.kind === "income" ? "green" : "orange"}">${t.kind === "income" ? "↗" : "↘"}</span>
      <div class="item-main"><b>${escapeHTML(t.category)}</b><small>${escapeHTML(t.note || t.kind)} · ${escapeHTML(t.created_at.slice(0,10))}</small></div>
      <b style="color:${t.kind === "income" ? "#159b72" : "#d97736"}">${t.kind === "income" ? "+" : "-"}${money(t.amount)}</b>
    </div>`).join("") : `<div class="empty-state">No transactions recorded yet.</div>`;
}
$("financeForm").addEventListener("submit", async e => {
  e.preventDefault();
  try {
    await api("/api/transactions", {method:"POST", body:JSON.stringify({
      kind:$("moneyKind").value, category:$("moneyCategory").value,
      amount:$("moneyAmount").value, note:$("moneyNote").value
    })});
    $("financeForm").reset(); await loadTransactions(); await loadSummary(); toast("Transaction saved.");
  } catch(err) { toast(err.message); }
});

async function loadWellness() {
  const rows = await api("/api/wellness");
  $("wellnessList").innerHTML = rows.length ? rows.map(w => `
    <div class="list-item"><span class="stat-icon orange">♡</span><div class="item-main"><b>${escapeHTML(w.mood)}</b><small>${w.water_glasses} glasses recorded · ${escapeHTML(w.note || "No note")} · ${escapeHTML(w.created_at.slice(0,10))}</small></div></div>`).join("") : `<div class="empty-state">No check-ins yet.</div>`;
}
$("wellnessForm").addEventListener("submit", async e => {
  e.preventDefault();
  try {
    await api("/api/wellness", {method:"POST", body:JSON.stringify({
      mood:$("mood").value, water_glasses:$("waterGlasses").value, note:$("wellnessNote").value
    })});
    $("wellnessForm").reset(); await loadWellness(); await loadSummary(); toast("Check-in saved.");
  } catch(err) { toast(err.message); }
});

async function loadContacts() {
  const rows = await api("/api/contacts");
  $("contactList").innerHTML = rows.length ? rows.map(c => `
    <div class="list-item"><div class="item-main"><b>${escapeHTML(c.name)}</b><small>${escapeHTML(c.phone)} · ${escapeHTML(c.relation || "Contact")}</small></div><button class="delete-btn" data-delete-contact="${c.id}">Delete</button></div>`).join("") : `<div class="empty-state">No contacts added yet.</div>`;
  document.querySelectorAll("[data-delete-contact]").forEach(b => b.addEventListener("click", async () => {
    await api(`/api/contacts/${b.dataset.deleteContact}`, {method:"DELETE"}); loadContacts(); toast("Contact deleted.");
  }));
}
$("contactForm").addEventListener("submit", async e => {
  e.preventDefault();
  try {
    await api("/api/contacts", {method:"POST", body:JSON.stringify({
      name:$("contactName").value, phone:$("contactPhone").value, relation:$("contactRelation").value
    })});
    $("contactForm").reset(); await loadContacts(); toast("Contact saved.");
  } catch(err) { toast(err.message); }
});

async function loadEco() {
  const rows = await api("/api/eco");
  $("ecoList").innerHTML = rows.length ? rows.map(r => `
    <div class="list-item"><span class="stat-icon green">♧</span><div class="item-main"><b>${escapeHTML(r.activity)}</b><small>${r.quantity ? escapeHTML(r.quantity) + " " + escapeHTML(r.unit) + " · " : ""}${escapeHTML(r.note || "Activity recorded")} · ${escapeHTML(r.created_at.slice(0,10))}</small></div></div>`).join("") : `<div class="empty-state">No eco activities recorded yet.</div>`;
}
$("ecoForm").addEventListener("submit", async e => {
  e.preventDefault();
  try {
    await api("/api/eco", {method:"POST", body:JSON.stringify({
      activity:$("ecoActivity").value, quantity:$("ecoQuantity").value,
      unit:$("ecoUnit").value, note:$("ecoNote").value
    })});
    $("ecoForm").reset(); await loadEco(); await loadSummary(); toast("Eco activity saved.");
  } catch(err) { toast(err.message); }
});

$("chatForm").addEventListener("submit", async e => {
  e.preventDefault();
  const question = $("chatQuestion").value.trim();
  if (!question) return;
  const box = $("chatMessages");
  box.insertAdjacentHTML("beforeend", `<div class="chat-bubble user">${escapeHTML(question)}</div>`);
  $("chatQuestion").value = "";
  try {
    const result = await api("/api/assistant", {method:"POST", body:JSON.stringify({question})});
    box.insertAdjacentHTML("beforeend", `<div class="chat-bubble bot">${escapeHTML(result.answer)}</div>`);
    box.scrollTop = box.scrollHeight;
  } catch(err) { toast(err.message); }
});

$("summarizeBtn").addEventListener("click", () => {
  const text = $("summaryInput").value.trim();
  if (!text) return toast("Paste some text first.");
  const sentences = text.match(/[^.!?]+[.!?]?/g) || [text];
  const words = text.split(/\s+/);
  let result;
  if (sentences.length <= 2) result = text;
  else {
    const first = sentences[0].trim();
    const middle = sentences[Math.floor(sentences.length / 2)].trim();
    const last = sentences[sentences.length - 1].trim();
    result = [first, middle, last].filter(Boolean).join(" ");
  }
  if (words.length < 45) result = text;
  $("summaryOutput").value = result;
  toast("Short extract created. Review it for accuracy.");
});
$("copySummary").addEventListener("click", async () => {
  if (!$("summaryOutput").value) return toast("There is no result to copy.");
  try { await navigator.clipboard.writeText($("summaryOutput").value); toast("Copied."); }
  catch { toast("Copy is not available in this browser."); }
});
$("wordInput").addEventListener("input", () => {
  const text = $("wordInput").value.trim();
  $("wordCount").textContent = `${text ? text.split(/\s+/).length : 0} words`;
  $("charCount").textContent = `${$("wordInput").value.length} characters`;
});
document.querySelectorAll("[data-case]").forEach(b => b.addEventListener("click", () => {
  const text = $("caseInput").value;
  const mode = b.dataset.case;
  $("caseOutput").value = mode === "upper" ? text.toUpperCase() :
    mode === "lower" ? text.toLowerCase() :
    text.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
}));

async function loadPage(page) {
  try {
    if (page === "overview") await loadSummary();
    if (page === "everyday") await loadTasks();
    if (page === "finance") { await loadTransactions(); await loadSummary(); }
    if (page === "wellness") { await loadWellness(); await loadContacts(); }
    if (page === "environment") await loadEco();
  } catch(err) { toast(err.message); }
}
function updateDate() {
  $("todayDate").textContent = new Intl.DateTimeFormat(undefined, {weekday:"short", day:"numeric", month:"short", year:"numeric"}).format(new Date());
}
updateDate();
loadPage("overview");
