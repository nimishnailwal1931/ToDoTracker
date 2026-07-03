/**
 * Utility helpers used across Journey.
 */
export const Utils = {
  uid(prefix = "id") {
    return `${prefix}_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
  },

  todayISO() {
    return new Date().toISOString().slice(0, 10);
  },

  tomorrowISO() {
    const next = new Date();
    next.setDate(next.getDate() + 1);
    return next.toISOString().slice(0, 10);
  },

  addDaysISO(input, days) {
    const date = new Date(input);
    date.setDate(date.getDate() + days);
    return date.toISOString().slice(0, 10);
  },

  formatLongDate(input) {
    const date = new Date(input);
    return date.toLocaleDateString(undefined, {
      weekday: "long",
      month: "short",
      day: "numeric",
      year: "numeric"
    });
  },

  clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  },

  sanitizeText(value = "") {
    return String(value).replace(/[<>]/g, "").trim();
  },

  toNumber(value, fallback = 0) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  },

  splitTags(tags) {
    if (!tags) return [];
    return tags
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean)
      .slice(0, 10);
  },

  calculateCompletion(tasks) {
    if (!tasks.length) return 0;
    const completed = tasks.filter((task) => task.status === "completed").length;
    return Math.round((completed / tasks.length) * 100);
  },

  startOfWeek(date = new Date()) {
    const copy = new Date(date);
    const day = copy.getDay();
    const diff = copy.getDate() - day + (day === 0 ? -6 : 1);
    copy.setDate(diff);
    copy.setHours(0, 0, 0, 0);
    return copy;
  },

  weekdayMap: {
    sun: 0,
    sunday: 0,
    mon: 1,
    monday: 1,
    tue: 2,
    tues: 2,
    tuesday: 2,
    wed: 3,
    wednesday: 3,
    thu: 4,
    thur: 4,
    thurs: 4,
    thursday: 4,
    fri: 5,
    friday: 5,
    sat: 6,
    saturday: 6
  },

  parseWeekdays(input = "") {
    return input
      .split(",")
      .map((value) => value.trim().toLowerCase())
      .map((value) => this.weekdayMap[value])
      .filter((value, index, array) => Number.isInteger(value) && array.indexOf(value) === index)
      .sort((a, b) => a - b);
  },

  nextNamedWeekday(baseISO, weekdayNumbers) {
    if (!weekdayNumbers.length) return null;
    const base = new Date(baseISO);

    for (let offset = 1; offset <= 14; offset += 1) {
      const candidate = new Date(base);
      candidate.setDate(candidate.getDate() + offset);
      if (weekdayNumbers.includes(candidate.getDay())) {
        return candidate.toISOString().slice(0, 10);
      }
    }

    return null;
  },

  sortByPriority(tasks) {
    const order = { high: 0, medium: 1, low: 2 };
    return [...tasks].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      const p = (order[a.priority] ?? 3) - (order[b.priority] ?? 3);
      if (p !== 0) return p;
      return (a.order ?? 0) - (b.order ?? 0);
    });
  },

  csvEscape(value) {
    const str = String(value ?? "");
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }
};
