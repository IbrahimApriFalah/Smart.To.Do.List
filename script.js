const taskInput = document.getElementById("taskInput");
const deadlineInput = document.getElementById("deadlineInput");
const priorityInput = document.getElementById("priorityInput");

const addTaskBtn = document.getElementById("addTaskBtn");
const taskList = document.getElementById("taskList");

const filterBtns = document.querySelectorAll(".filter-btn");
const searchTask = document.getElementById("searchTask");

const totalTasksEl = document.getElementById("totalTasks");
const completedTasksEl = document.getElementById("completedTasks");
const pendingTasksEl = document.getElementById("pendingTasks");

const editModal = document.getElementById("editModal");
const editTaskText = document.getElementById("editTaskText");
const editTaskDeadline = document.getElementById("editTaskDeadline");
const editTaskPriority = document.getElementById("editTaskPriority");

const saveEditBtn = document.getElementById("saveEditBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");

let tasks = JSON.parse(localStorage.getItem("tasks")) || [];
let currentFilter = "all";
let editIndex = null;


/* ============================= */
/* SAVE TASKS */
/* ============================= */

function saveTasks() {
    localStorage.setItem("tasks", JSON.stringify(tasks));
}


/* ============================= */
/* SORT TASK */
/* ============================= */

function sortTasks() {

    tasks.sort((a, b) => {

        if (a.completed !== b.completed) {
            return a.completed - b.completed;
        }

        const aTime = a.deadline ? new Date(a.deadline).getTime() : Infinity;
        const bTime = b.deadline ? new Date(b.deadline).getTime() : Infinity;

        return aTime - bTime;

    });

}


/* ============================= */
/* COUNTDOWN */
/* ============================= */

function getTimeLeft(deadline) {

    if (!deadline) return "No deadline";

    const diff = new Date(deadline) - new Date();

    if (diff <= 0) return "⚠ Due now";

    const totalSeconds = Math.floor(diff / 1000);

    const days = Math.floor(totalSeconds / (24 * 3600));
    const hours = Math.floor((totalSeconds % (24 * 3600)) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return `⏳ ${days}d ${hours}h ${minutes}m ${seconds}s left`;

}


/* ============================= */
/* URGENCY COLOR */
/* ============================= */

function getUrgencyClass(deadline, completed) {

    if (completed) return "completed-task";

    if (!deadline) return "";

    const diff = new Date(deadline) - new Date();

    const oneHour = 3600000;
    const oneDay = 86400000;

    if (diff <= oneHour) return "urgent";

    if (diff <= oneDay) return "warning";

    return "";

}


/* ============================= */
/* PRIORITY BADGE */
/* ============================= */

function getPriorityBadge(priority) {

    if (priority === "high") {
        return `<span class="priority high">🔺 HIGH</span>`;
    }

    if (priority === "medium") {
        return `<span class="priority medium">🔹 MEDIUM</span>`;
    }

    return `<span class="priority low">⚪ LOW</span>`;
}


/* ============================= */
/* NOTIFICATION */
/* ============================= */

function showNotification(message) {

    if (Notification.permission === "granted") {
        new Notification(message);
    } else {
        Notification.requestPermission();
    }

}


/* ============================= */
/* DEADLINE CHECK ENGINE */
/* ============================= */

function checkDeadlines() {

    const now = new Date().getTime();

    tasks.forEach(task => {

        if (!task.deadline || task.completed) return;

        const deadlineTime = new Date(task.deadline).getTime();
        const diff = deadlineTime - now;

        const oneDay = 86400000;


        /* 1 HARI SEBELUM */

        if (diff > 0 && diff <= oneDay && !task.notifiedBefore) {

            task.notifiedBefore = true;

            showNotification(`⏰ "${task.text}" is due tomorrow!`);

        }


        /* SAAT DEADLINE */

        if (diff <= 0 && diff > -60000 && !task.notifiedDue) {

            task.notifiedDue = true;

            showNotification(`🚨 "${task.text}" is due NOW!`);

        }


        /* 1 HARI SETELAH */

        if (diff <= -oneDay && !task.notifiedAfter) {

            task.notifiedAfter = true;

            showNotification(`⚠ "${task.text}" overdue 1 day!`);

        }

    });

    saveTasks();

}


/* ============================= */
/* UPDATE STATS */
/* ============================= */

function updateStats() {

    const total = tasks.length;
    const done = tasks.filter(t => t.completed).length;

    totalTasksEl.textContent = total;
    completedTasksEl.textContent = done;
    pendingTasksEl.textContent = total - done;

}


/* ============================= */
/* FILTER ENGINE */
/* ============================= */

function applyFilter(task) {

    if (currentFilter === "active") return !task.completed;

    if (currentFilter === "completed") return task.completed;

    return true;

}


/* ============================= */
/* RENDER TASKS */
/* ============================= */

function renderTasks() {

    sortTasks();

    taskList.innerHTML = "";

    tasks.forEach((task, index) => {

        if (!applyFilter(task)) return;

        const li = document.createElement("li");

        li.className = "task-item " + getUrgencyClass(task.deadline, task.completed);

        li.style.cursor = "default";

        li.innerHTML = `

<input type="checkbox" ${task.completed ? "checked" : ""}>

<div>

${getPriorityBadge(task.priority)}

<h3>${task.text}</h3>

<small>${getTimeLeft(task.deadline)}</small>

<small>Status: ${task.completed ? "COMPLETED" : "ACTIVE"}</small>

</div>

<div class="task-actions">

<button class="edit-btn">✏️</button>

<button class="delete-btn">🗑️</button>

</div>

`;


        /* CHECKBOX LOCK */

        li.querySelector("input").addEventListener("change", (e) => {

            if (tasks[index].completed && e.target.checked === false) {

                e.target.checked = true;

                return;

            }

            tasks[index].completed = e.target.checked;

            saveTasks();
            renderTasks();

        });


        /* DELETE */

        li.querySelector(".delete-btn").onclick = () => {

            tasks.splice(index, 1);

            saveTasks();
            renderTasks();

        };


        /* EDIT LOCK */

        li.querySelector(".edit-btn").onclick = () => {

            if (task.completed) {

                alert("Task sudah selesai dan tidak bisa diedit!");

                return;

            }

            editIndex = index;

            editTaskText.value = task.text;
            editTaskDeadline.value = task.deadline;
            editTaskPriority.value = task.priority;

            editModal.style.display = "flex";

        };


        taskList.appendChild(li);

    });

    updateStats();

}


/* ============================= */
/* ADD TASK VALIDATION */
/* ============================= */

addTaskBtn.onclick = () => {

    if (!taskInput.value.trim()) {

        alert("Please enter task!");

        return;

    }

    if (!deadlineInput.value) {

        alert("Please select deadline!");

        return;

    }

    if (!priorityInput.value) {

        alert("Please select priority!");

        return;

    }


    /* ADD TASK */

    tasks.push({

        text: taskInput.value,
        deadline: deadlineInput.value,
        priority: priorityInput.value,

        completed: false,

        notifiedBefore: false,
        notifiedDue: false,
        notifiedAfter: false

    });


    taskInput.value = "";
    deadlineInput.value = "";
    priorityInput.selectedIndex = 0;


    saveTasks();
    renderTasks();

};


/* ============================= */
/* SAVE EDIT */
/* ============================= */

saveEditBtn.onclick = () => {

    tasks[editIndex].text = editTaskText.value;
    tasks[editIndex].deadline = editTaskDeadline.value;
    tasks[editIndex].priority = editTaskPriority.value;

    saveTasks();
    renderTasks();

    editModal.style.display = "none";

};


/* ============================= */
/* CANCEL EDIT */
/* ============================= */

cancelEditBtn.onclick = () => {

    editModal.style.display = "none";

};


/* ============================= */
/* FILTER BUTTON */
/* ============================= */

filterBtns.forEach(btn => {

    btn.onclick = () => {

        filterBtns.forEach(b => b.classList.remove("active"));

        btn.classList.add("active");

        currentFilter = btn.dataset.filter;

        renderTasks();

    };

});


/* ============================= */
/* SEARCH */
/* ============================= */

searchTask.oninput = renderTasks;


/* ============================= */
/* INIT */
/* ============================= */

renderTasks();


/* ============================= */
/* REALTIME ENGINE */
/* ============================= */

setInterval(() => {

    checkDeadlines();
    renderTasks();

}, 1000);
