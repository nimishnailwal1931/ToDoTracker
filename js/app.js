import { Storage } from "./storage.js";
import { TaskService } from "./tasks.js";
import { Dashboard } from "./dashboard.js";
import { CalendarView } from "./calendar.js";
import { Timeline } from "./timeline.js";
import { Analytics } from "./charts.js";
import { Heatmap } from "./heatmap.js";
import { Achievements } from "./achievements.js";
import { SettingsView } from "./settings.js";
import { NotificationService } from "./notifications.js";
import { Utils } from "./utils.js";
import { createDemoState } from "./demo-data.js";

class JourneyApp {
  constructor() {
    this.isDemoMode = new URLSearchParams(window.location.search).get("demo") === "1";
    this.storage = new Storage(this.isDemoMode ? "journey.demo.v1" : "journey.v1");
    this.state = this.storage.load();
    if (this.isDemoMode && !this.state.tasks.length) {
      this.state = this.storage.migrate(createDemoState());
      this.storage.save(this.state);
    }
    this.taskService = new TaskService(this.state, () => this.saveAndRender());

    this.dashboard = new Dashboard(document.getElementById("page-dashboard"), this.state, this.taskService);
    this.calendar = new CalendarView(document.getElementById("page-calendar"), this.state, (date) =>
      this.openDayLogModal(date)
    );
    this.timeline = new Timeline(
      document.getElementById("page-timeline"),
      this.state,
      (date) => this.clearTimelineCompleted(date),
      () => this.clearAllTimelineCompleted()
    );
    this.analytics = new Analytics(document.getElementById("page-analytics"), this.state);
    this.heatmap = new Heatmap(document.getElementById("page-analytics"), this.state);
    this.achievements = new Achievements(document.getElementById("page-achievements"), this.state);
    this.settingsView = new SettingsView(
      document.getElementById("page-settings"),
      this.state,
      () => this.saveState(),
      () => this.renderAll(),
      (nextState) => this.importState(nextState),
      () => this.loadDemoData(),
      (message, type) => this.showToast(message, type)
    );
    this.notifications = new NotificationService(this.state);

    this.currentPage = "dashboard";
    this.dragContext = { sourceId: null, plan: "today" };

    this.cacheDom();
    this.applyTheme();
    this.bindEvents();
    this.taskService.moveTomorrowToTodayIfNeeded();
    this.renderAll();
    this.registerServiceWorker();
  }

  cacheDom() {
    this.pageTitle = document.getElementById("page-title");
    this.todayDate = document.getElementById("today-date");
    this.todayList = document.getElementById("today-task-list");
    this.tomorrowList = document.getElementById("tomorrow-task-list");
    this.toastRegion = document.getElementById("toast-region");

    this.taskModal = document.getElementById("task-modal");
    this.taskForm = document.getElementById("task-form");
    this.taskModalTitle = document.getElementById("task-modal-title");

    this.daylogModal = document.getElementById("daylog-modal");
    this.daylogForm = document.getElementById("daylog-form");
  }

  bindEvents() {
    document.querySelectorAll(".nav-link").forEach((button) => {
      button.addEventListener("click", () => this.goToPage(button.dataset.page));
    });

    document.getElementById("quick-add-btn")?.addEventListener("click", () => this.openTaskModal());
    document.getElementById("task-cancel")?.addEventListener("click", () => this.taskModal.close());
    document.getElementById("daylog-cancel")?.addEventListener("click", () => this.daylogModal.close());

    document.getElementById("task-search")?.addEventListener("input", () => this.renderTaskLists());
    document.getElementById("task-filter-category")?.addEventListener("change", () => this.renderTaskLists());
    document.getElementById("task-filter-priority")?.addEventListener("change", () => this.renderTaskLists());
    document.getElementById("task-filter-status")?.addEventListener("change", () => this.renderTaskLists());
    document.getElementById("task-sort")?.addEventListener("change", () => this.renderTaskLists());
    document.getElementById("clear-completed-btn")?.addEventListener("click", () => this.clearCompletedTasks());

    document.getElementById("theme-toggle")?.addEventListener("click", () => {
      const next = this.state.settings.theme === "dark" ? "light" : "dark";
      this.state.settings.theme = next;
      this.saveState();
      this.applyTheme();
    });

    document.getElementById("menu-toggle")?.addEventListener("click", () => {
      document.querySelector(".sidebar")?.classList.toggle("open");
    });

    this.taskForm.addEventListener("submit", (event) => {
      event.preventDefault();
      this.saveTaskForm();
    });

    this.daylogForm.addEventListener("submit", (event) => {
      event.preventDefault();
      this.saveDayLog();
    });

    this.todayList.addEventListener("click", (event) => this.handleTaskAction(event, "today"));
    this.tomorrowList.addEventListener("click", (event) => this.handleTaskAction(event, "tomorrow"));

    this.todayList.addEventListener("dragstart", (event) => this.onDragStart(event, "today"));
    this.tomorrowList.addEventListener("dragstart", (event) => this.onDragStart(event, "tomorrow"));
    this.todayList.addEventListener("dragover", (event) => this.onDragOver(event));
    this.tomorrowList.addEventListener("dragover", (event) => this.onDragOver(event));
    this.todayList.addEventListener("drop", (event) => this.onDrop(event, "today"));
    this.tomorrowList.addEventListener("drop", (event) => this.onDrop(event, "tomorrow"));

    document.addEventListener("keydown", (event) => this.handleKeydown(event));
    document.getElementById("task-recurring")?.addEventListener("change", () => this.updateRecurringFieldVisibility());
  }

  saveAndRender() {
    this.saveState();
    this.renderAll();
  }

  saveState() {
    this.storage.save(this.state);
  }

  importState(nextState) {
    const migrated = this.storage.migrate(nextState);
    Object.keys(this.state).forEach((key) => delete this.state[key]);
    Object.assign(this.state, migrated);
    this.saveState();
    this.applyTheme();
    this.renderAll();
  }

  loadDemoData() {
    this.importState(createDemoState());
    this.showToast("Demo workspace loaded", "success");
    this.goToPage("dashboard");
  }

  goToPage(page) {
    this.currentPage = page;
    document.querySelectorAll(".nav-link").forEach((link) => {
      link.classList.toggle("active", link.dataset.page === page);
    });

    document.querySelectorAll(".page").forEach((panel) => {
      panel.classList.remove("active");
    });

    const target = document.getElementById(`page-${page}`);
    if (target) target.classList.add("active");

    const labels = {
      dashboard: "Dashboard",
      today: "Today's Tasks",
      tomorrow: "Tomorrow Planner",
      calendar: "Calendar",
      timeline: "Journey Timeline",
      analytics: "Analytics",
      achievements: "Achievements",
      settings: "Settings"
    };

    this.pageTitle.textContent = labels[page] || "Journey";
    this.renderPage(page);
  }

  renderPage(page) {
    if (page === "dashboard") this.dashboard.render();
    if (page === "today" || page === "tomorrow") this.renderTaskLists();
    if (page === "calendar") this.calendar.render();
    if (page === "timeline") this.timeline.render();
    if (page === "analytics") {
      this.analytics.render();
      const analyticsRoot = document.getElementById("page-analytics");
      const heatmapHost = document.createElement("div");
      heatmapHost.style.marginTop = "12px";
      analyticsRoot.appendChild(heatmapHost);
      this.heatmap.root = heatmapHost;
      this.heatmap.render();
    }
    if (page === "achievements") this.achievements.render();
    if (page === "settings") this.settingsView.render();
  }

  renderAll() {
    this.todayDate.textContent = Utils.formatLongDate(new Date());
    this.renderCategorySelects();
    this.renderTaskLists();
    this.renderPage(this.currentPage);
    this.notifications.start();
    this.updateRecurringFieldVisibility();
    if (this.isDemoMode) {
      this.showToast("Demo mode active in isolated local storage", "info", 2200);
      this.isDemoMode = false;
    }
  }

  renderCategorySelects() {
    const categorySelect = document.getElementById("task-category");
    const filterCategory = document.getElementById("task-filter-category");

    categorySelect.innerHTML = this.state.categories.map((cat) => `<option value="${cat}">${cat}</option>`).join("");

    const currentValue = filterCategory.value || "all";
    filterCategory.innerHTML = ["<option value=\"all\">All categories</option>"]
      .concat(this.state.categories.map((cat) => `<option value="${cat}">${cat}</option>`))
      .join("");
    filterCategory.value = this.state.categories.includes(currentValue) ? currentValue : "all";
  }

  getTaskQuery(plan) {
    return {
      plan,
      search: document.getElementById("task-search")?.value || "",
      category: document.getElementById("task-filter-category")?.value || "all",
      priority: document.getElementById("task-filter-priority")?.value || "all",
      status: document.getElementById("task-filter-status")?.value || "active",
      sort: document.getElementById("task-sort")?.value || "priority"
    };
  }

  renderTaskLists() {
    const todayTasks = this.taskService.query(this.getTaskQuery("today"));
    const tomorrowTasks = this.taskService.query(this.getTaskQuery("tomorrow"));

    this.todayList.innerHTML = todayTasks.map((task) => this.taskCard(task)).join("");
    this.tomorrowList.innerHTML = tomorrowTasks.map((task) => this.taskCard(task)).join("");

    this.bindDragCards(this.todayList);
    this.bindDragCards(this.tomorrowList);

    document.getElementById("today-empty")?.classList.toggle("hidden", todayTasks.length > 0);
    document.getElementById("tomorrow-empty")?.classList.toggle("hidden", tomorrowTasks.length > 0);
  }

  clearCompletedTasks() {
    const scope = this.currentPage === "tomorrow" ? "tomorrow" : "today";
    const removed = this.taskService.removeCompleted(scope);

    if (removed === 0) {
      this.showToast("No completed tasks to delete", "info");
      return;
    }

    this.showToast(`Deleted ${removed} completed task${removed === 1 ? "" : "s"}`, "success");
  }

  clearTimelineCompleted(date) {
    const removed = this.taskService.removeCompletedByDate(date);
    if (removed === 0) {
      this.showToast("No completed tasks to delete for that day", "info");
      return;
    }

    this.showToast(`Deleted ${removed} completed task${removed === 1 ? "" : "s"} from the timeline`, "success");
  }

  clearAllTimelineCompleted() {
    const removed = this.taskService.removeCompleted("all");
    if (removed === 0) {
      this.showToast("No completed tasks to delete in the timeline", "info");
      return;
    }

    this.showToast(`Deleted ${removed} completed task${removed === 1 ? "" : "s"} from the timeline`, "success");
  }

  bindDragCards(container) {
    container.querySelectorAll(".task-card").forEach((card) => {
      card.setAttribute("draggable", "true");
      card.tabIndex = 0;
    });
  }

  taskCard(task) {
    const due = task.dueDate ? `${task.dueDate}${task.dueTime ? ` ${task.dueTime}` : ""}` : "No due date";
    const subtasksDone = task.subtasks.filter((sub) => sub.done).length;

    return `
      <article class="task-card" data-task-id="${task.id}" aria-label="Task ${task.title}">
        <div class="task-top">
          <div>
            <h4 class="${task.status === "completed" ? "completed-title" : ""}">${task.title}</h4>
            <p>${task.description || "No description"}</p>
          </div>
          <input type="checkbox" aria-label="Complete task" data-action="complete" ${
            task.status === "completed" ? "checked" : ""
          } />
        </div>
        <div class="task-meta">
          <span class="badge priority-${task.priority}">${task.priority}</span>
          <span class="badge">${task.category}</span>
          <span class="badge">${due}</span>
          <span class="badge">${task.pinned ? "Pinned" : "Normal"}</span>
          ${task.recurring?.type !== "none" ? `<span class="badge">Repeats ${task.recurring.type}</span>` : ""}
          <span class="badge">Subtasks ${subtasksDone}/${task.subtasks.length}</span>
        </div>
        ${
          task.tags.length
            ? `<p>${task.tags.map((tag) => `#${tag}`).join(" ")}</p>`
            : ""
        }
        <div class="task-actions">
          <button data-action="edit">Edit</button>
          <button data-action="duplicate">Duplicate</button>
          <button data-action="pin">${task.pinned ? "Unpin" : "Pin"}</button>
          <button data-action="archive">${task.archived ? "Unarchive" : "Archive"}</button>
          <button data-action="subtasks">Subtasks</button>
          <button data-action="delete">Delete</button>
        </div>
      </article>
    `;
  }

  handleTaskAction(event, plan) {
    const target = event.target.closest("[data-action]");
    const card = event.target.closest("[data-task-id]");
    if (!target || !card) return;

    const taskId = card.dataset.taskId;
    const action = target.dataset.action;
    const task = this.taskService.findById(taskId);
    if (!task) return;

    if (action === "complete") {
      if (task.status === "completed") {
        this.taskService.undoComplete(taskId);
      } else {
        const eligibility = this.taskService.canComplete(task);
        if (!eligibility.allowed) {
          this.showToast(eligibility.reason, "error", 2600);
          this.renderTaskLists();
          return;
        }
        this.taskService.complete(taskId);
      }
      return;
    }

    if (action === "edit") {
      this.openTaskModal(task);
      return;
    }

    if (action === "duplicate") {
      this.taskService.duplicate(taskId);
      return;
    }

    if (action === "pin") {
      this.taskService.togglePin(taskId);
      return;
    }

    if (action === "archive") {
      this.taskService.toggleArchive(taskId);
      return;
    }

    if (action === "delete") {
      if (window.confirm("Delete this task permanently?")) {
        this.taskService.remove(taskId);
      }
      return;
    }

    if (action === "subtasks") {
      this.editSubtasks(task, plan);
    }
  }

  editSubtasks(task) {
    const current = task.subtasks.map((sub) => `${sub.done ? "[x]" : "[ ]"} ${sub.title}`).join("\n");
    const next = window.prompt(
      "Edit subtasks (one per line, prefix with [x] for completed):",
      current || "[ ] Example subtask"
    );
    if (next === null) return;

    const subtasks = next
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => ({
        id: Utils.uid("sub"),
        done: line.startsWith("[x]"),
        title: line.replace(/^\[(x| )\]\s*/i, "")
      }));

    this.taskService.setSubtasks(task.id, subtasks);
  }

  onDragStart(event, plan) {
    const card = event.target.closest(".task-card");
    if (!card) return;
    this.dragContext = { sourceId: card.dataset.taskId, plan };
    card.classList.add("dragging");
    event.dataTransfer.effectAllowed = "move";
  }

  onDragOver(event) {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }

  onDrop(event, plan) {
    event.preventDefault();
    const targetCard = event.target.closest(".task-card");
    if (!targetCard || this.dragContext.plan !== plan) return;
    this.taskService.reorder(plan, this.dragContext.sourceId, targetCard.dataset.taskId);
    document.querySelectorAll(".task-card.dragging").forEach((card) => card.classList.remove("dragging"));
  }

  openTaskModal(task = null) {
    this.taskModalTitle.textContent = task ? "Edit Task" : "Add Task";

    const defaults = {
      id: "",
      title: "",
      description: "",
      category: this.state.categories[0],
      priority: "medium",
      dueDate: "",
      dueTime: "",
      estimatedDuration: "",
      actualDuration: "",
      tags: [],
      notes: "",
      recurring: { type: "none", customRule: "" },
      plannedFor: this.currentPage === "tomorrow" ? "tomorrow" : "today"
    };

    const data = task ? { ...defaults, ...task } : defaults;

    document.getElementById("task-id").value = data.id;
    document.getElementById("task-title").value = data.title;
    document.getElementById("task-description").value = data.description;
    document.getElementById("task-category").value = data.category;
    document.getElementById("task-priority").value = data.priority;
    document.getElementById("task-due-date").value = data.dueDate;
    document.getElementById("task-due-time").value = data.dueTime;
    document.getElementById("task-estimated").value = data.estimatedDuration || "";
    document.getElementById("task-actual").value = data.actualDuration || "";
    document.getElementById("task-tags").value = (data.tags || []).join(", ");
    document.getElementById("task-notes").value = data.notes || "";
    document.getElementById("task-recurring").value = data.recurring?.type || "none";
    document.getElementById("task-custom-rule").value = data.recurring?.customRule || "";
    document.getElementById("task-planned-for").value = data.plannedFor;

    this.updateRecurringFieldVisibility();
    this.taskModal.showModal();
  }

  saveTaskForm() {
    const id = document.getElementById("task-id").value;

    const payload = {
      title: document.getElementById("task-title").value,
      description: document.getElementById("task-description").value,
      category: document.getElementById("task-category").value,
      priority: document.getElementById("task-priority").value,
      dueDate: document.getElementById("task-due-date").value,
      dueTime: document.getElementById("task-due-time").value,
      estimatedDuration: document.getElementById("task-estimated").value,
      actualDuration: document.getElementById("task-actual").value,
      tags: Utils.splitTags(document.getElementById("task-tags").value),
      notes: document.getElementById("task-notes").value,
      recurring: {
        type: document.getElementById("task-recurring").value,
        customRule: document.getElementById("task-custom-rule").value
      },
      plannedFor: document.getElementById("task-planned-for").value
    };

    if (payload.recurring.type === "custom" && !payload.recurring.customRule.trim()) {
      this.showToast("Add a custom recurrence rule before saving", "error");
      return;
    }

    if (id) this.taskService.update(id, payload);
    else this.taskService.add(payload);

    this.taskModal.close();
    this.taskForm.reset();
    this.updateRecurringFieldVisibility();
    this.showToast(id ? "Task updated" : "Task created", "success");
  }

  openDayLogModal(dateISO) {
    const existing = this.state.dayLogs[dateISO] || {};
    document.getElementById("daylog-title").textContent = `Daily Reflection - ${dateISO}`;
    document.getElementById("daylog-date").value = dateISO;
    document.getElementById("daylog-mood").value = existing.mood || "🙂";
    document.getElementById("daylog-hours").value = existing.hoursWorked || "";
    document.getElementById("daylog-reading").value = existing.readingPages || "";
    document.getElementById("daylog-workout").value = existing.workout || "";
    document.getElementById("daylog-journal").value = existing.journal || "";
    document.getElementById("daylog-highlights").value = existing.highlights || "";
    document.getElementById("daylog-lessons").value = existing.lessonsLearned || "";
    this.daylogModal.showModal();
  }

  saveDayLog() {
    const date = document.getElementById("daylog-date").value;
    if (!date) return;

    this.state.dayLogs[date] = {
      mood: document.getElementById("daylog-mood").value,
      hoursWorked: Number(document.getElementById("daylog-hours").value || 0),
      readingPages: Number(document.getElementById("daylog-reading").value || 0),
      workout: document.getElementById("daylog-workout").value,
      journal: document.getElementById("daylog-journal").value,
      highlights: document.getElementById("daylog-highlights").value,
      lessonsLearned: document.getElementById("daylog-lessons").value
    };

    this.saveAndRender();
    this.daylogModal.close();
    this.showToast("Reflection saved", "success");
  }

  updateRecurringFieldVisibility() {
    const recurring = document.getElementById("task-recurring");
    const wrap = document.getElementById("task-custom-rule-wrap");
    const input = document.getElementById("task-custom-rule");
    if (!recurring || !wrap || !input) return;
    const isCustom = recurring.value === "custom";
    wrap.classList.toggle("hidden", !isCustom);
    input.required = isCustom;
  }

  handleKeydown(event) {
    const tag = event.target?.tagName;
    const isTyping = ["INPUT", "TEXTAREA", "SELECT"].includes(tag);

    if (event.key === "/" && !isTyping) {
      event.preventDefault();
      document.getElementById("task-search")?.focus();
      return;
    }

    if (event.key.toLowerCase() === "n" && !isTyping) {
      event.preventDefault();
      this.openTaskModal();
      return;
    }

    if (event.key === "Escape") {
      document.querySelector(".sidebar")?.classList.remove("open");
    }
  }

  showToast(message, type = "info", duration = 1800) {
    if (!this.toastRegion) return;
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.textContent = message;
    this.toastRegion.appendChild(toast);
    window.setTimeout(() => {
      toast.remove();
    }, duration);
  }

  applyTheme() {
    const root = document.documentElement;
    const theme = this.state.settings.theme;

    if (theme === "system") {
      const dark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      root.dataset.theme = dark ? "dark" : "light";
    } else {
      root.dataset.theme = theme;
    }

    const accentHex = this.state.settings.accentColor || "#4F46E5";
    root.style.setProperty("--color-primary", accentHex);
    const rgb = this.hexToRgb(accentHex);
    if (rgb) root.style.setProperty("--accent-rgb", `${rgb.r}, ${rgb.g}, ${rgb.b}`);
  }

  hexToRgb(hex) {
    const clean = hex.replace("#", "");
    if (clean.length !== 6) return null;
    return {
      r: Number.parseInt(clean.slice(0, 2), 16),
      g: Number.parseInt(clean.slice(2, 4), 16),
      b: Number.parseInt(clean.slice(4, 6), 16)
    };
  }

  registerServiceWorker() {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./service-worker.js").catch((error) => {
        console.error("Service worker registration failed", error);
      });
    }
  }
}

window.addEventListener("DOMContentLoaded", () => {
  // Initialize app after DOM is ready for predictable binding.
  new JourneyApp();
});
