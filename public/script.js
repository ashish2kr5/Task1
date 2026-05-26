const form = document.querySelector("#task-form");
const taskList = document.querySelector("#task-list");
const emptyState = document.querySelector("#empty-state");
const formMessage = document.querySelector("#form-message");
const taskCounter = document.querySelector("#task-counter");
const refreshButton = document.querySelector("#refresh-button");
const API_BASE = window.location.protocol === "file:" ? "http://localhost:3000/api" : "/api";
const LOCAL_STORAGE_KEY = "todo-list-tasks";
let useLocalStorage = false;

async function apiRequest(url, options = {}) {
  const response = await fetch(`${API_BASE}${url}`, {
    headers: { "Content-Type": "application/json" },
    ...options
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: "Something went wrong." }));
    throw new Error(error.message);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

function readLocalTasks() {
  return JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY) || "[]");
}

function writeLocalTasks(tasks) {
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(tasks));
}

function createTaskId() {
  if (window.crypto && window.crypto.randomUUID) {
    return window.crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function makeLocalTask(task) {
  return {
    id: createTaskId(),
    name: String(task.name || "").trim(),
    description: String(task.description || "").trim(),
    completed: false,
    createdAt: new Date().toISOString()
  };
}

function addLocalTask(task) {
  const tasks = readLocalTasks();
  const newTask = makeLocalTask(task);

  tasks.unshift(newTask);
  writeLocalTasks(tasks);
  return newTask;
}

async function getTasks() {
  if (useLocalStorage) {
    return readLocalTasks();
  }

  try {
    return await apiRequest("/tasks");
  } catch (error) {
    useLocalStorage = true;
    return readLocalTasks();
  }
}

async function createTask(task) {
  if (useLocalStorage) {
    return addLocalTask(task);
  }

  try {
    return await apiRequest("/tasks", {
      method: "POST",
      body: JSON.stringify(task)
    });
  } catch (error) {
    useLocalStorage = true;
    return addLocalTask(task);
  }
}

async function updateTask(id, completed) {
  if (useLocalStorage) {
    const tasks = readLocalTasks().map((task) =>
      task.id === id ? { ...task, completed } : task
    );
    writeLocalTasks(tasks);
    return;
  }

  try {
    return await apiRequest(`/tasks/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ completed })
    });
  } catch (error) {
    useLocalStorage = true;
    const tasks = readLocalTasks().map((task) =>
      task.id === id ? { ...task, completed } : task
    );
    writeLocalTasks(tasks);
  }
}

async function removeTask(id) {
  if (useLocalStorage) {
    const tasks = readLocalTasks().filter((task) => task.id !== id);
    writeLocalTasks(tasks);
    return;
  }

  try {
    return await apiRequest(`/tasks/${id}`, { method: "DELETE" });
  } catch (error) {
    useLocalStorage = true;
    const tasks = readLocalTasks().filter((task) => task.id !== id);
    writeLocalTasks(tasks);
  }
}

function setMessage(message, isError = false) {
  formMessage.textContent = message;
  formMessage.style.color = isError ? "#dc2626" : "#667085";
}

function renderTasks(tasks) {
  taskList.innerHTML = "";
  emptyState.classList.toggle("visible", tasks.length === 0);
  taskCounter.textContent = `${tasks.length} ${tasks.length === 1 ? "task" : "tasks"}`;

  tasks.forEach((task) => {
    const item = document.createElement("li");
    item.className = `task-item${task.completed ? " completed" : ""}`;

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.completed;
    checkbox.setAttribute("aria-label", `Mark ${task.name} as complete`);
    checkbox.addEventListener("change", () => toggleTask(task.id, checkbox.checked));

    const content = document.createElement("div");
    content.className = "task-content";

    const name = document.createElement("p");
    name.className = "task-name";
    name.textContent = task.name;

    const description = document.createElement("p");
    description.className = "task-description";
    description.textContent = task.description || "No description";

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-button";
    deleteButton.type = "button";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", () => deleteTask(task.id));

    content.append(name, description);
    item.append(checkbox, content, deleteButton);
    taskList.append(item);
  });
}

async function loadTasks() {
  try {
    const tasks = await getTasks();
    renderTasks(tasks);
  } catch (error) {
    setMessage(error.message, true);
  }
}

async function addTask(event) {
  event.preventDefault();
  const data = new FormData(form);
  const task = {
    name: data.get("name"),
    description: data.get("description")
  };

  if (!String(task.name || "").trim()) {
    setMessage("Task name is required.", true);
    return;
  }

  try {
    await createTask(task);

    form.reset();
    setMessage("Task added.");
    await loadTasks();
  } catch (error) {
    setMessage(error.message, true);
  }
}

async function toggleTask(id, completed) {
  try {
    await updateTask(id, completed);
    await loadTasks();
  } catch (error) {
    setMessage(error.message, true);
  }
}

async function deleteTask(id) {
  try {
    await removeTask(id);
    setMessage("Task deleted.");
    await loadTasks();
  } catch (error) {
    setMessage(error.message, true);
  }
}

form.addEventListener("submit", addTask);
refreshButton.addEventListener("click", loadTasks);

loadTasks();
