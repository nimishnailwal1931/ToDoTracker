import { Utils } from "./utils.js";

export class CalendarView {
  constructor(root, state, openDayLog) {
    this.root = root;
    this.state = state;
    this.openDayLog = openDayLog;
    this.current = new Date();
    this.view = "month";
  }

  render() {
    const month = this.current.toLocaleDateString(undefined, { month: "long", year: "numeric" });

    this.root.innerHTML = `
      <div class="calendar-head">
        <div>
          <h3>${month}</h3>
          <p>Review tasks, completion and mood by day.</p>
        </div>
        <div class="inline-actions">
          <div class="view-toggle">
            <button class="ghost-btn" data-view="month">Month</button>
            <button class="ghost-btn" data-view="week">Week</button>
            <button class="ghost-btn" data-view="day">Day</button>
          </div>
          <button class="ghost-btn" data-nav="prev">Previous</button>
          <button class="ghost-btn" data-nav="next">Next</button>
        </div>
      </div>
      <div id="calendar-grid"></div>
    `;

    this.renderGrid();
    this.wireEvents();
  }

  wireEvents() {
    this.root.querySelectorAll("[data-nav]").forEach((button) => {
      button.addEventListener("click", () => {
        const dir = button.dataset.nav;
        if (this.view === "month") {
          this.current.setMonth(this.current.getMonth() + (dir === "next" ? 1 : -1));
        } else if (this.view === "week") {
          this.current.setDate(this.current.getDate() + (dir === "next" ? 7 : -7));
        } else {
          this.current.setDate(this.current.getDate() + (dir === "next" ? 1 : -1));
        }
        this.render();
      });
    });

    this.root.querySelectorAll("[data-view]").forEach((button) => {
      button.addEventListener("click", () => {
        this.view = button.dataset.view;
        this.render();
      });
    });
  }

  renderGrid() {
    const target = this.root.querySelector("#calendar-grid");
    if (!target) return;

    if (this.view === "day") {
      const iso = this.current.toISOString().slice(0, 10);
      target.innerHTML = this.renderDayDetails(iso);
      target.querySelector("button")?.addEventListener("click", () => this.openDayLog(iso));
      return;
    }

    if (this.view === "week") {
      const weekStart = Utils.startOfWeek(this.current);
      const days = [];
      for (let i = 0; i < 7; i += 1) {
        const d = new Date(weekStart);
        d.setDate(weekStart.getDate() + i);
        days.push(d);
      }
      target.innerHTML = `
        <div class="calendar-grid">
          ${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((w) => `<div class="weekday">${w}</div>`).join("")}
          ${days.map((date) => this.renderDayCell(date, false)).join("")}
        </div>
      `;
      this.attachDayClicks(target);
      return;
    }

    const year = this.current.getFullYear();
    const month = this.current.getMonth();
    const first = new Date(year, month, 1);
    const startDay = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const prevMonthDays = new Date(year, month, 0).getDate();

    const cells = [];
    for (let i = 0; i < startDay; i += 1) {
      const day = prevMonthDays - startDay + i + 1;
      cells.push(new Date(year, month - 1, day));
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      cells.push(new Date(year, month, day));
    }

    while (cells.length % 7 !== 0) {
      const day = cells.length - (startDay + daysInMonth) + 1;
      cells.push(new Date(year, month + 1, day));
    }

    target.innerHTML = `
      <div class="calendar-grid">
        ${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((w) => `<div class="weekday">${w}</div>`).join("")}
        ${cells.map((date) => this.renderDayCell(date, date.getMonth() !== month)).join("")}
      </div>
    `;

    this.attachDayClicks(target);
  }

  renderDayCell(date, otherMonth = false) {
    const iso = date.toISOString().slice(0, 10);
    const tasks = this.state.tasks.filter((task) => (task.dueDate || task.createdDate) === iso);
    const completion = Utils.calculateCompletion(tasks);
    const log = this.state.dayLogs[iso];
    const isToday = iso === Utils.todayISO();

    return `
      <button class="day-cell ${isToday ? "today" : ""} ${otherMonth ? "other-month" : ""}" data-date="${iso}">
        <div>${date.getDate()}</div>
        <div class="day-stats">
          <div>${tasks.length} tasks</div>
          <div>${completion}% done</div>
          <div>${log?.mood ?? ""}</div>
        </div>
      </button>
    `;
  }

  renderDayDetails(iso) {
    const tasks = this.state.tasks.filter((task) => (task.dueDate || task.createdDate) === iso);
    const completion = Utils.calculateCompletion(tasks);
    const log = this.state.dayLogs[iso] || {};

    return `
      <article class="panel">
        <h3>${Utils.formatLongDate(iso)}</h3>
        <p>Completion: ${completion}%</p>
        <p>Tasks: ${tasks.length}</p>
        <p>Mood: ${log.mood || "No mood logged"}</p>
        <p>Journal: ${log.journal || "No journal entry"}</p>
        <button class="primary-btn" type="button">Edit Reflection</button>
      </article>
    `;
  }

  attachDayClicks(target) {
    target.querySelectorAll("[data-date]").forEach((button) => {
      button.addEventListener("click", () => {
        this.openDayLog(button.dataset.date);
      });
    });
  }
}
