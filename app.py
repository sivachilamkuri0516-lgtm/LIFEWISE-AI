from flask import Flask, render_template, request, jsonify
import sqlite3
from pathlib import Path
from datetime import datetime, date

app = Flask(__name__)
DB_PATH = Path(__file__).with_name("lifewise.db")

def db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    with db() as conn:
        conn.execute("""CREATE TABLE IF NOT EXISTS tasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            due_date TEXT,
            done INTEGER DEFAULT 0,
            created_at TEXT NOT NULL
        )""")
        conn.execute("""CREATE TABLE IF NOT EXISTS transactions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            kind TEXT NOT NULL,
            category TEXT NOT NULL,
            amount REAL NOT NULL,
            note TEXT,
            created_at TEXT NOT NULL
        )""")
        conn.execute("""CREATE TABLE IF NOT EXISTS wellness (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            mood TEXT NOT NULL,
            water_glasses INTEGER DEFAULT 0,
            note TEXT,
            created_at TEXT NOT NULL
        )""")
        conn.execute("""CREATE TABLE IF NOT EXISTS eco_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            activity TEXT NOT NULL,
            quantity REAL DEFAULT 0,
            unit TEXT DEFAULT '',
            note TEXT,
            created_at TEXT NOT NULL
        )""")
        conn.execute("""CREATE TABLE IF NOT EXISTS contacts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            phone TEXT NOT NULL,
            relation TEXT DEFAULT ''
        )""")

@app.get("/")
def home():
    return render_template("index.html")

@app.get("/api/summary")
def summary():
    with db() as conn:
        tasks = conn.execute("SELECT COUNT(*) total, SUM(done) completed FROM tasks").fetchone()
        money = conn.execute("""
            SELECT
              COALESCE(SUM(CASE WHEN kind='income' THEN amount ELSE 0 END),0) income,
              COALESCE(SUM(CASE WHEN kind='expense' THEN amount ELSE 0 END),0) expense
            FROM transactions
        """).fetchone()
        eco = conn.execute("SELECT COUNT(*) total FROM eco_logs").fetchone()
        wellness = conn.execute("SELECT COUNT(*) total FROM wellness").fetchone()
    return jsonify({
        "tasks_total": tasks["total"] or 0,
        "tasks_completed": tasks["completed"] or 0,
        "income": round(money["income"], 2),
        "expense": round(money["expense"], 2),
        "balance": round(money["income"] - money["expense"], 2),
        "eco_logs": eco["total"] or 0,
        "wellness_logs": wellness["total"] or 0
    })

@app.get("/api/tasks")
def get_tasks():
    with db() as conn:
        rows = conn.execute("SELECT * FROM tasks ORDER BY done ASC, id DESC").fetchall()
    return jsonify([dict(r) for r in rows])

@app.post("/api/tasks")
def add_task():
    data = request.get_json(force=True)
    title = (data.get("title") or "").strip()
    if not title:
        return jsonify(error="Please enter a task."), 400
    due = data.get("due_date") or ""
    with db() as conn:
        cur = conn.execute(
            "INSERT INTO tasks(title,due_date,created_at) VALUES(?,?,?)",
            (title, due, datetime.now().isoformat(timespec="seconds"))
        )
        task_id = cur.lastrowid
    return jsonify(id=task_id, title=title, due_date=due, done=0), 201

@app.patch("/api/tasks/<int:task_id>")
def toggle_task(task_id):
    with db() as conn:
        row = conn.execute("SELECT done FROM tasks WHERE id=?", (task_id,)).fetchone()
        if row is None:
            return jsonify(error="Task not found."), 404
        new_value = 0 if row["done"] else 1
        conn.execute("UPDATE tasks SET done=? WHERE id=?", (new_value, task_id))
    return jsonify(done=new_value)

@app.delete("/api/tasks/<int:task_id>")
def delete_task(task_id):
    with db() as conn:
        conn.execute("DELETE FROM tasks WHERE id=?", (task_id,))
    return jsonify(ok=True)

@app.get("/api/transactions")
def get_transactions():
    with db() as conn:
        rows = conn.execute("SELECT * FROM transactions ORDER BY id DESC LIMIT 30").fetchall()
    return jsonify([dict(r) for r in rows])

@app.post("/api/transactions")
def add_transaction():
    data = request.get_json(force=True)
    kind = data.get("kind")
    category = (data.get("category") or "").strip()
    note = (data.get("note") or "").strip()
    try:
        amount = float(data.get("amount", 0))
    except (TypeError, ValueError):
        amount = 0
    if kind not in ("income", "expense") or not category or amount <= 0:
        return jsonify(error="Enter a valid type, category and amount greater than zero."), 400
    with db() as conn:
        cur = conn.execute(
            "INSERT INTO transactions(kind,category,amount,note,created_at) VALUES(?,?,?,?,?)",
            (kind, category, amount, note, datetime.now().isoformat(timespec="seconds"))
        )
    return jsonify(id=cur.lastrowid, ok=True), 201

@app.get("/api/wellness")
def get_wellness():
    with db() as conn:
        rows = conn.execute("SELECT * FROM wellness ORDER BY id DESC LIMIT 10").fetchall()
    return jsonify([dict(r) for r in rows])

@app.post("/api/wellness")
def add_wellness():
    data = request.get_json(force=True)
    mood = (data.get("mood") or "").strip()
    try:
        water = max(0, min(30, int(data.get("water_glasses", 0))))
    except (ValueError, TypeError):
        water = 0
    note = (data.get("note") or "").strip()
    if not mood:
        return jsonify(error="Choose a mood first."), 400
    with db() as conn:
        conn.execute(
            "INSERT INTO wellness(mood,water_glasses,note,created_at) VALUES(?,?,?,?)",
            (mood, water, note, datetime.now().isoformat(timespec="seconds"))
        )
    return jsonify(ok=True), 201

@app.get("/api/eco")
def get_eco():
    with db() as conn:
        rows = conn.execute("SELECT * FROM eco_logs ORDER BY id DESC LIMIT 20").fetchall()
    return jsonify([dict(r) for r in rows])

@app.post("/api/eco")
def add_eco():
    data = request.get_json(force=True)
    activity = (data.get("activity") or "").strip()
    unit = (data.get("unit") or "").strip()
    note = (data.get("note") or "").strip()
    try:
        quantity = max(0, float(data.get("quantity", 0)))
    except (ValueError, TypeError):
        quantity = 0
    if not activity:
        return jsonify(error="Enter an environmental activity."), 400
    with db() as conn:
        conn.execute(
            "INSERT INTO eco_logs(activity,quantity,unit,note,created_at) VALUES(?,?,?,?,?)",
            (activity, quantity, unit, note, datetime.now().isoformat(timespec="seconds"))
        )
    return jsonify(ok=True), 201

@app.get("/api/contacts")
def get_contacts():
    with db() as conn:
        rows = conn.execute("SELECT * FROM contacts ORDER BY name").fetchall()
    return jsonify([dict(r) for r in rows])

@app.post("/api/contacts")
def add_contact():
    data = request.get_json(force=True)
    name = (data.get("name") or "").strip()
    phone = (data.get("phone") or "").strip()
    relation = (data.get("relation") or "").strip()
    if not name or not phone:
        return jsonify(error="Name and phone number are required."), 400
    with db() as conn:
        conn.execute("INSERT INTO contacts(name,phone,relation) VALUES(?,?,?)", (name, phone, relation))
    return jsonify(ok=True), 201

@app.delete("/api/contacts/<int:contact_id>")
def delete_contact(contact_id):
    with db() as conn:
        conn.execute("DELETE FROM contacts WHERE id=?", (contact_id,))
    return jsonify(ok=True)

@app.post("/api/assistant")
def assistant():
    data = request.get_json(force=True)
    question = (data.get("question") or "").strip()
    if not question:
        return jsonify(answer="Type a question to get started.")
    q = question.lower()
    if any(word in q for word in ["budget", "expense", "spending", "save money"]):
        answer = "Try recording your income and expenses in the Finance section. Review your categories regularly and set a realistic savings goal. This is general organization help, not professional financial advice."
    elif any(word in q for word in ["recycle", "waste", "environment", "plastic"]):
        answer = "Start by separating reusable, recyclable and general waste according to your local collection rules. You can record your activity in the Environment section."
    elif any(word in q for word in ["stress", "sad", "mood", "wellness", "sleep"]):
        answer = "You can use the Wellness section to record how you feel and track routines. If you are worried about your health or safety, speak with a trusted person or a qualified professional."
    elif any(word in q for word in ["task", "plan", "reminder", "organize"]):
        answer = "Break the work into small steps, add the most important task first, and give each task a realistic due date. You can manage tasks in Everyday Life."
    elif any(word in q for word in ["scam", "fraud", "suspicious", "password"]):
        answer = "Be careful with urgent messages, unexpected links and requests for passwords or one-time codes. Verify requests using an official contact method. Never share passwords or OTPs."
    else:
        answer = "I am the LIFEWISE starter assistant. I can guide you around everyday planning, budgeting organization, wellness habits, environmental actions and basic digital safety. For reliable answers, verify important information with an appropriate professional or official source."
    return jsonify(answer=answer)

@app.get("/api/today")
def today():
    return jsonify(date=date.today().isoformat())

if __name__ == "__main__":
    init_db()
    app.run(debug=True)
