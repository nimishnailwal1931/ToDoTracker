import { Utils } from "./utils.js";

/**
 * Domain engine for task operations.
 */
export class TaskService {
  constructor(state, onChange) {
    this.state = state;
    this.onChange = onChange;
  }

  all() {
    return this.state.tasks;
  }

  byPlan(plan = "today") {
    return this.state.tasks.filter((task) => !task.archived && task.plannedFor === plan);
  }

  findById(id) {
    return this.state.tasks.find((task) => task.id === id) || null;
  }

  canComplete(task) {
    if (!task) return { allowed: false, reason: "Task not found." };
    if (task.status === "completed") return { allowed: false, reason: "Task is already completed." };
    if (!task.dueDate) return { allowed: true, reason: "" };

    const today = Utils.todayISO();
    if (task.dueDate > today) {
      return {
        allowed: false,
        reason: `This task is scheduled for ${task.dueDate} and cannot be completed early.`
      };
    }

    return { allowed: true, reason: "" };
  }

  add(payload) {
    const recurring = this.normalizeRecurring(payload.recurring);
    const task = {
      id: Utils.uid("task"),
      title: Utils.sanitizeText(payload.title),
      description: Utils.sanitizeText(payload.description || ""),
      category: payload.category || "Other",
      priority: payload.priority || "medium",
      estimatedDuration: Utils.toNumber(payload.estimatedDuration, 0),
      actualDuration: Utils.toNumber(payload.actualDuration, 0),
      dueDate: payload.dueDate || "",
      dueTime: payload.dueTime || "",
      createdDate: Utils.todayISO(),
      completedDate: "",
      status: "pending",
      notes: Utils.sanitizeText(payload.notes || ""),
      tags: Array.isArray(payload.tags) ? payload.tags : [],
      pinned: Boolean(payload.pinned),
      archived: false,
      recurring,
      subtasks: Array.isArray(payload.subtasks) ? payload.subtasks : [],
      sourceTaskId: payload.sourceTaskId || "",
      plannedFor: payload.plannedFor || "today",
      order: this.nextOrder(payload.plannedFor || "today")
    };

    this.state.tasks.push(task);
    this.commit();
    return task;
  }

  update(id, patch) {
    const task = this.findById(id);
    if (!task) return null;
    const recurring = patch.recurring !== undefined ? this.normalizeRecurring(patch.recurring) : task.recurring;
    const merged = {
      ...task,
      ...patch,
      title: patch.title !== undefined ? Utils.sanitizeText(patch.title) : task.title,
      description: patch.description !== undefined ? Utils.sanitizeText(patch.description) : task.description,
      notes: patch.notes !== undefined ? Utils.sanitizeText(patch.notes) : task.notes,
      tags: patch.tags !== undefined ? patch.tags : task.tags,
      recurring,
      estimatedDuration:
        patch.estimatedDuration !== undefined
          ? Utils.toNumber(patch.estimatedDuration, 0)
          : task.estimatedDuration,
      actualDuration:
        patch.actualDuration !== undefined ? Utils.toNumber(patch.actualDuration, 0) : task.actualDuration
    };

    Object.assign(task, merged);
    this.commit();
    return task;
  }

  remove(id) {
    const index = this.state.tasks.findIndex((task) => task.id === id);
    if (index < 0) return false;
    this.state.tasks.splice(index, 1);
    this.commit();
    return true;
  }

  removeCompleted(plan = "all") {
    const before = this.state.tasks.length;
    this.state.tasks = this.state.tasks.filter((task) => {
      const matchesPlan = plan === "all" ? true : task.plannedFor === plan;
      return !(matchesPlan && task.status === "completed");
    });

    const removed = before - this.state.tasks.length;
    if (removed > 0) {
      this.commit();
    }

    return removed;
  }

  removeCompletedByDate(date) {
    const before = this.state.tasks.length;
    this.state.tasks = this.state.tasks.filter((task) => {
      const taskDate = task.dueDate || task.createdDate;
      return !(task.status === "completed" && taskDate === date);
    });

    const removed = before - this.state.tasks.length;
    if (removed > 0) {
      this.commit();
    }

    return removed;
  }

  duplicate(id) {
    const task = this.findById(id);
    if (!task) return null;
    return this.add({
      ...task,
      title: `${task.title} (Copy)`,
      status: "pending",
      completedDate: "",
      actualDuration: 0,
      archived: false,
      pinned: false,
      subtasks: task.subtasks.map((sub) => ({ ...sub, done: false }))
    });
  }

  complete(id) {
    const task = this.findById(id);
    const eligibility = this.canComplete(task);
    if (!eligibility.allowed) return null;
    task.status = "completed";
    task.completedDate = Utils.todayISO();
    if (!task.actualDuration && task.estimatedDuration) {
      task.actualDuration = task.estimatedDuration;
    }

    this.spawnRecurring(task);
    this.commit();
    return task;
  }

  undoComplete(id) {
    const task = this.findById(id);
    if (!task || task.status !== "completed") return null;
    task.status = "pending";
    task.completedDate = "";
    this.commit();
    return task;
  }

  togglePin(id) {
    const task = this.findById(id);
    if (!task) return null;
    task.pinned = !task.pinned;
    this.commit();
    return task;
  }

  toggleArchive(id) {
    const task = this.findById(id);
    if (!task) return null;
    task.archived = !task.archived;
    task.status = task.archived ? "archived" : "pending";
    this.commit();
    return task;
  }

  setSubtasks(id, subtasks) {
    const task = this.findById(id);
    if (!task) return null;
    task.subtasks = subtasks;
    this.commit();
    return task;
  }

  reorder(plan, sourceId, targetId) {
    if (sourceId === targetId) return;
    const items = this.byPlan(plan).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const from = items.findIndex((item) => item.id === sourceId);
    const to = items.findIndex((item) => item.id === targetId);
    if (from < 0 || to < 0) return;

    const [moved] = items.splice(from, 1);
    items.splice(to, 0, moved);
    items.forEach((task, index) => {
      task.order = index;
    });

    this.commit();
  }

  moveTomorrowToTodayIfNeeded() {
    const today = Utils.todayISO();
    const last = this.state.settings.lastRolloverDate;
    if (last === today) return false;

    for (const task of this.state.tasks) {
      if (task.plannedFor === "tomorrow" && !task.archived && task.status !== "completed") {
        task.plannedFor = "today";
        if (!task.dueDate) task.dueDate = today;
      }
    }

    this.state.settings.lastRolloverDate = today;
    this.commit();
    return true;
  }

  query({ plan = "today", search = "", category = "all", priority = "all", status = "active", sort = "priority" }) {
    const needle = search.trim().toLowerCase();

    let tasks = this.state.tasks.filter((task) => task.plannedFor === plan);

    if (status !== "all") {
      tasks = tasks.filter((task) => {
        if (status === "active") return !task.archived && task.status !== "completed";
        if (status === "completed") return task.status === "completed";
        if (status === "archived") return task.archived;
        return true;
      });
    }

    if (category !== "all") tasks = tasks.filter((task) => task.category === category);
    if (priority !== "all") tasks = tasks.filter((task) => task.priority === priority);

    if (needle) {
      tasks = tasks.filter((task) => {
        const haystack = [
          task.title,
          task.description,
          task.notes,
          task.category,
          task.priority,
          task.status,
          task.plannedFor,
          task.dueDate,
          task.dueTime,
          task.pinned ? "pinned" : "unpinned",
          task.archived ? "archived" : "active",
          task.status === "completed" ? "done finished complete completed" : "pending incomplete active",
          task.recurring?.type || "",
          ...(task.tags || [])
        ]
          .join(" ")
          .toLowerCase();
        return haystack.includes(needle);
      });
    }

    return this.sort(tasks, sort);
  }

  sort(tasks, sortType) {
    if (sortType === "date") {
      return [...tasks].sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return (a.order ?? 0) - (b.order ?? 0);
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(`${a.dueDate}T${a.dueTime || "00:00"}`) - new Date(`${b.dueDate}T${b.dueTime || "00:00"}`);
      });
    }

    if (sortType === "alphabetical") {
      return [...tasks].sort((a, b) => a.title.localeCompare(b.title));
    }

    if (sortType === "completion") {
      return [...tasks].sort((a, b) => {
        const aPct = a.subtasks.length
          ? a.subtasks.filter((subtask) => subtask.done).length / a.subtasks.length
          : a.status === "completed"
            ? 1
            : 0;
        const bPct = b.subtasks.length
          ? b.subtasks.filter((subtask) => subtask.done).length / b.subtasks.length
          : b.status === "completed"
            ? 1
            : 0;
        return bPct - aPct;
      });
    }

    return Utils.sortByPriority(tasks);
  }

  nextOrder(plan) {
    const max = this.state.tasks
      .filter((task) => task.plannedFor === plan)
      .reduce((acc, task) => Math.max(acc, task.order ?? 0), -1);
    return max + 1;
  }

  spawnRecurring(task) {
    const recurring = this.normalizeRecurring(task.recurring);
    if (recurring.type === "none") return;

    const nextDate = this.nextRecurringDate(task.dueDate || Utils.todayISO(), recurring);
    if (!nextDate) return;

    const duplicateExists = this.state.tasks.some(
      (candidate) =>
        candidate.id !== task.id &&
        candidate.sourceTaskId === task.id &&
        candidate.dueDate === nextDate &&
        candidate.status !== "completed"
    );
    if (duplicateExists) return;

    this.state.tasks.push({
      ...task,
      id: Utils.uid("task"),
      title: task.title,
      status: "pending",
      completedDate: "",
      createdDate: Utils.todayISO(),
      dueDate: nextDate,
      actualDuration: 0,
      archived: false,
      pinned: false,
      sourceTaskId: task.id,
      recurring,
      subtasks: task.subtasks.map((subtask) => ({ ...subtask, done: false })),
      plannedFor: "tomorrow"
    });
  }

  nextRecurringDate(baseISO, recurring) {
    const type = typeof recurring === "string" ? recurring : recurring?.type || "none";
    const base = new Date(baseISO);
    if (Number.isNaN(base.getTime())) return null;

    const bumpDays = (n) => {
      const d = new Date(base);
      d.setDate(d.getDate() + n);
      return d.toISOString().slice(0, 10);
    };

    if (type === "daily") return bumpDays(1);
    if (type === "weekdays") {
      let candidate = new Date(base);
      do {
        candidate.setDate(candidate.getDate() + 1);
      } while ([0, 6].includes(candidate.getDay()));
      return candidate.toISOString().slice(0, 10);
    }
    if (type === "weekly") return bumpDays(7);

    if (type === "monthly") {
      const d = new Date(base);
      d.setMonth(d.getMonth() + 1);
      return d.toISOString().slice(0, 10);
    }

    if (type === "yearly") {
      const d = new Date(base);
      d.setFullYear(d.getFullYear() + 1);
      return d.toISOString().slice(0, 10);
    }

    if (type === "custom") {
      return this.nextCustomRecurringDate(baseISO, recurring?.customRule || "");
    }
    return null;
  }

  nextCustomRecurringDate(baseISO, customRule) {
    const rule = String(customRule || "").trim().toLowerCase();
    if (!rule) return null;

    const everyMatch = rule.match(/^every\s+(\d+)\s+(day|days|week|weeks|month|months|year|years)$/);
    if (everyMatch) {
      return this.bumpByUnit(baseISO, Number(everyMatch[1]), everyMatch[2]);
    }

    const compactMatch = rule.match(/^(days|weeks|months|years):(\d+)$/);
    if (compactMatch) {
      return this.bumpByUnit(baseISO, Number(compactMatch[2]), compactMatch[1]);
    }

    const weekdayMatch = rule.match(/^(weekdays|weekly):(.+)$/);
    if (weekdayMatch) {
      return Utils.nextNamedWeekday(baseISO, Utils.parseWeekdays(weekdayMatch[2]));
    }

    return null;
  }

  bumpByUnit(baseISO, amount, unit) {
    if (!amount) return null;
    if (unit.startsWith("day")) return Utils.addDaysISO(baseISO, amount);
    if (unit.startsWith("week")) return Utils.addDaysISO(baseISO, amount * 7);

    const base = new Date(baseISO);
    if (unit.startsWith("month")) {
      base.setMonth(base.getMonth() + amount);
      return base.toISOString().slice(0, 10);
    }

    if (unit.startsWith("year")) {
      base.setFullYear(base.getFullYear() + amount);
      return base.toISOString().slice(0, 10);
    }

    return null;
  }

  normalizeRecurring(recurring) {
    if (!recurring) return { type: "none", customRule: "" };
    if (typeof recurring === "string") return { type: recurring, customRule: "" };

    return {
      type: recurring.type || "none",
      customRule: Utils.sanitizeText(recurring.customRule || "")
    };
  }

  commit() {
    this.onChange();
  }
}
