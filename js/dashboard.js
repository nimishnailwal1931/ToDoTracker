import { Utils } from "./utils.js";

const QUOTES = [
  "Consistency compounds faster than intensity.",
  "One focused hour beats eight distracted ones.",
  "Your future is built in quiet daily reps.",
  "Progress is a practice, not a moment.",
  "Tiny actions become identity over time."
];

export class Dashboard {
  constructor(root, state, taskService) {
    this.root = root;
    this.state = state;
    this.taskService = taskService;
  }

  render() {
    const today = this.state.tasks.filter((task) => task.plannedFor === "today" && !task.archived);
    const completed = today.filter((task) => task.status === "completed").length;
    const remaining = today.length - completed;
    const completion = Utils.calculateCompletion(today);

    const streak = this.calculateStreak();
    const longest = this.calculateLongestStreak();
    const weeklyData = this.weeklyCompletion();
    const upcoming = this.state.tasks
      .filter((task) => task.status !== "completed" && !task.archived && task.dueDate)
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
      .slice(0, 5);

    const quote = QUOTES[this.state.settings.quoteSeed % QUOTES.length];

    this.root.innerHTML = `
      <div class="dashboard-hero">
        <article class="panel hero-banner">
          <div class="hero-grid">
            <div>
              <p>Daily system</p>
              <h3>Build momentum, not just checkmarks.</h3>
              <p>Plan tomorrow before today ends, keep your streak alive, and review how your habits compound.</p>
              <div class="shortcut-strip">
                <span class="shortcut-pill">N: New task</span>
                <span class="shortcut-pill">/: Focus search</span>
                <span class="shortcut-pill">Esc: Close panels</span>
              </div>
            </div>
            <div class="stat-stack">
              <strong>${today.length} active today</strong>
              <strong>${upcoming.length} upcoming</strong>
              <strong>${completion}% consistency</strong>
            </div>
          </div>
        </article>
        <article class="panel quote-box">
          <h3>Motivational Quote</h3>
          <p>${quote}</p>
        </article>
      </div>
      <div class="kpi-grid">
        ${this.kpi("Today's Progress", `${completion}%`)}
        ${this.kpi("Current Streak", `${streak} days`)}
        ${this.kpi("Longest Streak", `${longest} days`)}
        ${this.kpi("Tasks Completed", String(completed))}
        ${this.kpi("Tasks Remaining", String(remaining < 0 ? 0 : remaining))}
        ${this.kpi("Completion %", `${completion}%`)}
      </div>
      <div class="content-grid-2">
        <article class="panel">
          <h3>Weekly Productivity</h3>
          <div class="weekly-bars">
            ${weeklyData
              .map(
                (entry) => `
                <div class="bar-col">
                  <div class="bar" style="height:${Math.max(6, entry.value)}%"></div>
                  <span class="bar-label">${entry.label}</span>
                </div>
              `
              )
              .join("")}
          </div>
        </article>

        <article class="panel">
          <h3>Focus Summary</h3>
          <div class="list-plain">
            <div class="list-item"><span>Completed today</span><strong>${completed}</strong></div>
            <div class="list-item"><span>Remaining today</span><strong>${remaining < 0 ? 0 : remaining}</strong></div>
            <div class="list-item"><span>Longest streak</span><strong>${longest} days</strong></div>
          </div>
        </article>
      </div>

      <div class="content-grid-2">
        <article class="panel">
          <h3>Upcoming Tasks</h3>
          <div class="list-plain">
            ${
              upcoming.length
                ? upcoming
                    .map(
                      (task) => `
                        <div class="list-item">
                          <span>${task.title}</span>
                          <strong>${task.dueDate}</strong>
                        </div>
                      `
                    )
                    .join("")
                : `<p>No upcoming tasks. Plan your next milestone.</p>`
            }
          </div>
        </article>

        <article class="panel">
          <h3>Progress Meter</h3>
          <div class="progress-wrap">
            <span>${completion}% completed</span>
            <div class="progress-bar"><div class="progress-fill" style="width:${completion}%"></div></div>
          </div>
        </article>
      </div>
    `;

    const miniStreak = document.getElementById("streak-mini-value");
    if (miniStreak) miniStreak.textContent = `${streak} days`;
  }

  kpi(label, value) {
    return `<article class="kpi-card"><h4>${label}</h4><div class="value">${value}</div></article>`;
  }

  weeklyCompletion() {
    const start = Utils.startOfWeek();
    const labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

    return labels.map((label, index) => {
      const day = new Date(start);
      day.setDate(start.getDate() + index);
      const iso = day.toISOString().slice(0, 10);
      const tasks = this.state.tasks.filter((task) => task.dueDate === iso || task.createdDate === iso);
      return {
        label,
        value: Utils.calculateCompletion(tasks)
      };
    });
  }

  calculateStreak() {
    let streak = 0;
    const date = new Date();

    while (true) {
      const iso = date.toISOString().slice(0, 10);
      const tasks = this.state.tasks.filter((task) => task.plannedFor === "today" && task.dueDate === iso);
      const completion = Utils.calculateCompletion(tasks);
      if (tasks.length && completion >= 60) {
        streak += 1;
        date.setDate(date.getDate() - 1);
      } else {
        break;
      }
    }

    return streak;
  }

  calculateLongestStreak() {
    const days = [...new Set(this.state.tasks.map((task) => task.dueDate).filter(Boolean))].sort();
    let current = 0;
    let max = 0;

    for (const day of days) {
      const tasks = this.state.tasks.filter((task) => task.dueDate === day);
      const completion = Utils.calculateCompletion(tasks);
      if (tasks.length && completion >= 60) {
        current += 1;
        if (current > max) max = current;
      } else {
        current = 0;
      }
    }

    return max;
  }
}
