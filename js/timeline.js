import { Utils } from "./utils.js";

export class Timeline {
  constructor(root, state, onDeleteCompleted, onDeleteAllCompleted) {
    this.root = root;
    this.state = state;
    this.onDeleteCompleted = onDeleteCompleted;
    this.onDeleteAllCompleted = onDeleteAllCompleted;
  }

  render() {
    const dates = [...new Set(this.state.tasks.map((task) => task.dueDate || task.createdDate).filter(Boolean))]
      .sort((a, b) => (a < b ? 1 : -1))
      .slice(0, 120);

    if (!dates.length) {
      this.root.innerHTML = `
        <div class="empty-state">
          <div class="empty-illustration"></div>
          <h4>Your journey starts with one task</h4>
          <p>Complete tasks and write daily reflections to build your timeline.</p>
        </div>
      `;
      return;
    }

    this.root.innerHTML = `
      <div class="section-head">
        <div>
          <h3>Journey Timeline</h3>
          <p>Daily cards that document growth, consistency and lessons learned.</p>
        </div>
        <button class="ghost-btn" data-action="delete-all-completed-timeline" type="button">Delete All Completed</button>
      </div>
      <div class="timeline-wrap">
        ${dates.map((date) => this.renderCard(date)).join("")}
      </div>
    `;

    this.bindEvents();
  }

  renderCard(date) {
    const tasks = this.state.tasks.filter((task) => (task.dueDate || task.createdDate) === date);
    const completed = tasks.filter((task) => task.status === "completed").length;
    const completion = Utils.calculateCompletion(tasks);
    const log = this.state.dayLogs[date] || {};
    const score = this.productivityScore(tasks, log, completion);

    return `
      <article class="timeline-card">
        <div class="timeline-top">
          <h4>${Utils.formatLongDate(date)}</h4>
          <div class="task-actions">
            <span class="badge">Score ${score.toFixed(1)}</span>
            ${completed ? `<button data-action="delete-completed-day" data-date="${date}">Delete completed</button>` : ""}
          </div>
        </div>

        <div class="timeline-stats">
          <div class="stat-chip">Completion: <strong>${completion}%</strong></div>
          <div class="stat-chip">Finished: <strong>${completed}</strong></div>
          <div class="stat-chip">Mood: <strong>${log.mood || "-"}</strong></div>
          <div class="stat-chip">Hours: <strong>${log.hoursWorked || 0}</strong></div>
          <div class="stat-chip">Reading: <strong>${log.readingPages || 0} pages</strong></div>
        </div>

        <p><strong>Workout:</strong> ${log.workout || "No workout tracked"}</p>
        <p><strong>Highlights:</strong> ${log.highlights || "No highlights recorded"}</p>
        <p><strong>Lessons:</strong> ${log.lessonsLearned || "No lessons recorded"}</p>
        <p><strong>Journal:</strong> ${log.journal || "No journal entry for this day."}</p>
      </article>
    `;
  }

  bindEvents() {
    this.root.querySelectorAll("[data-action='delete-completed-day']").forEach((button) => {
      button.addEventListener("click", () => {
        this.onDeleteCompleted?.(button.dataset.date);
      });
    });

    this.root.querySelector("[data-action='delete-all-completed-timeline']")?.addEventListener("click", () => {
      this.onDeleteAllCompleted?.();
    });
  }

  productivityScore(tasks, log, completion) {
    const focusTime = tasks.reduce((acc, task) => acc + (task.actualDuration || task.estimatedDuration || 0), 0);
    const highPriorityCompleted = tasks.filter(
      (task) => task.priority === "high" && task.status === "completed"
    ).length;
    const missed = tasks.filter((task) => task.status !== "completed" && !task.archived).length;

    const score =
      completion * 0.45 +
      Math.min(20, focusTime / 12) +
      highPriorityCompleted * 4 +
      (log.journal ? 4 : 0) +
      (log.workout ? 4 : 0) -
      missed * 2;

    return Utils.clamp(score, 0, 100);
  }
}
