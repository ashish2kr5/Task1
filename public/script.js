const form = document.querySelector("#task-form");
const taskList = document.querySelector("#task-list");
const emptyState = document.querySelector("#empty-state");
const formMessage = document.querySelector("#form-message");
const taskCounter = document.querySelector("#task-counter");
const refreshButton = document.querySelector("#refresh-button");

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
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
    const tasks = await apiRequest("/api/tasks");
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

  try {
    await apiRequest("/api/tasks", {
      method: "POST",
      body: JSON.stringify(task)
    });

    form.reset();
    setMessage("Task added.");
    await loadTasks();
  } catch (error) {
    setMessage(error.message, true);
  }
}

async function toggleTask(id, completed) {
  try {
    await apiRequest(`/api/tasks/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ completed })
    });
    await loadTasks();
  } catch (error) {
    setMessage(error.message, true);
  }
}

async function deleteTask(id) {
  try {
    await apiRequest(`/api/tasks/${id}`, { method: "DELETE" });
    setMessage("Task deleted.");
    await loadTasks();
  } catch (error) {
    setMessage(error.message, true);
  }
}

form.addEventListener("submit", addTask);
refreshButton.addEventListener("click", loadTasks);

loadTasks();
