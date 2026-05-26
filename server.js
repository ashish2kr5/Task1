const express = require("express");
const fs = require("fs/promises");
const path = require("path");
const { randomUUID } = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "tasks.json");

app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  next();
});

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

async function ensureDataFile() {
  await fs.mkdir(DATA_DIR, { recursive: true });

  try {
    await fs.access(DATA_FILE);
  } catch {
    await fs.writeFile(DATA_FILE, "[]", "utf8");
  }
}

async function readTasks() {
  await ensureDataFile();
  const file = await fs.readFile(DATA_FILE, "utf8");
  return JSON.parse(file);
}

async function writeTasks(tasks) {
  await ensureDataFile();
  await fs.writeFile(DATA_FILE, JSON.stringify(tasks, null, 2), "utf8");
}

app.get("/api/tasks", async (req, res) => {
  try {
    const tasks = await readTasks();
    res.json(tasks);
  } catch (error) {
    console.error("Unable to load tasks:", error);
    res.status(500).json({ message: "Unable to load tasks." });
  }
});

app.post("/api/tasks", async (req, res) => {
  const name = String(req.body.name || "").trim();
  const description = String(req.body.description || "").trim();

  if (!name) {
    return res.status(400).json({ message: "Task name is required." });
  }

  try {
    const tasks = await readTasks();
    const task = {
      id: randomUUID(),
      name,
      description,
      completed: false,
      createdAt: new Date().toISOString()
    };

    tasks.unshift(task);
    await writeTasks(tasks);
    res.status(201).json(task);
  } catch (error) {
    console.error("Unable to add task:", error);
    res.status(500).json({ message: "Unable to add task." });
  }
});

app.patch("/api/tasks/:id", async (req, res) => {
  try {
    const tasks = await readTasks();
    const task = tasks.find((item) => item.id === req.params.id);

    if (!task) {
      return res.status(404).json({ message: "Task not found." });
    }

    if (typeof req.body.completed === "boolean") {
      task.completed = req.body.completed;
    }

    await writeTasks(tasks);
    res.json(task);
  } catch (error) {
    console.error("Unable to update task:", error);
    res.status(500).json({ message: "Unable to update task." });
  }
});

app.delete("/api/tasks/:id", async (req, res) => {
  try {
    const tasks = await readTasks();
    const nextTasks = tasks.filter((task) => task.id !== req.params.id);

    if (nextTasks.length === tasks.length) {
      return res.status(404).json({ message: "Task not found." });
    }

    await writeTasks(nextTasks);
    res.status(204).send();
  } catch (error) {
    console.error("Unable to delete task:", error);
    res.status(500).json({ message: "Unable to delete task." });
  }
});

app.listen(PORT, () => {
  console.log(`To-Do List app running at http://localhost:${PORT}`);
});
