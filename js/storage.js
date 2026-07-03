import { Utils } from "./utils.js";

/**
 * Storage gateway for all local persistence.
 * No module should directly access localStorage.
 */
export class Storage {
  constructor(namespace = "journey.v1") {
    this.namespace = namespace;
    this.memoryFallback = null;
  }

  createDefaultState() {
    return {
      version: 1,
      tasks: [],
      dayLogs: {},
      categories: [
        "Work",
        "Study",
        "Health",
        "Fitness",
        "Reading",
        "Finance",
        "Personal",
        "Coding",
        "Shopping",
        "Other"
      ],
      settings: {
        theme: "system",
        accentColor: "#4F46E5",
        notifications: false,
        lastRolloverDate: Utils.todayISO(),
        quoteSeed: 0
      }
    };
  }

  load() {
    try {
      const raw = localStorage.getItem(this.namespace);
      if (!raw) return this.createDefaultState();
      const parsed = JSON.parse(raw);
      return this.migrate(parsed);
    } catch (error) {
      console.error("Failed to load Journey state", error);
      return this.memoryFallback ?? this.createDefaultState();
    }
  }

  save(state) {
    try {
      localStorage.setItem(this.namespace, JSON.stringify(state));
      this.memoryFallback = state;
      return true;
    } catch (error) {
      console.error("Failed to save Journey state", error);
      this.memoryFallback = state;
      return false;
    }
  }

  migrate(state) {
    const merged = {
      ...this.createDefaultState(),
      ...state,
      settings: {
        ...this.createDefaultState().settings,
        ...(state?.settings ?? {})
      }
    };

    if (!Array.isArray(merged.tasks)) merged.tasks = [];
    if (!Array.isArray(merged.categories)) merged.categories = this.createDefaultState().categories;
    if (!merged.dayLogs || typeof merged.dayLogs !== "object") merged.dayLogs = {};

    merged.tasks = merged.tasks.map((task, idx) => ({
      id: task.id || Utils.uid("task"),
      title: Utils.sanitizeText(task.title || "Untitled task"),
      description: Utils.sanitizeText(task.description || ""),
      category: task.category || "Other",
      priority: task.priority || "medium",
      estimatedDuration: Utils.toNumber(task.estimatedDuration, 0),
      actualDuration: Utils.toNumber(task.actualDuration, 0),
      dueDate: task.dueDate || "",
      dueTime: task.dueTime || "",
      createdDate: task.createdDate || Utils.todayISO(),
      completedDate: task.completedDate || "",
      status: task.status || "pending",
      notes: Utils.sanitizeText(task.notes || ""),
      tags: Array.isArray(task.tags) ? task.tags : [],
      pinned: Boolean(task.pinned),
      archived: Boolean(task.archived),
      recurring:
        typeof task.recurring === "string"
          ? { type: task.recurring, customRule: "" }
          : {
              type: task.recurring?.type || "none",
              customRule: task.recurring?.customRule || ""
            },
      subtasks: Array.isArray(task.subtasks) ? task.subtasks : [],
      sourceTaskId: task.sourceTaskId || "",
      plannedFor: task.plannedFor || "today",
      order: Utils.toNumber(task.order, idx)
    }));

    return merged;
  }
}
