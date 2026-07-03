import { Utils } from "./utils.js";

export class Heatmap {
  constructor(root, state) {
    this.root = root;
    this.state = state;
  }

  render() {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - 364);

    const cells = [];
    for (let i = 0; i < 365; i += 1) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const iso = d.toISOString().slice(0, 10);
      const tasks = this.state.tasks.filter((task) => (task.dueDate || task.createdDate) === iso);
      const completion = Utils.calculateCompletion(tasks);
      const level = this.intensityLevel(completion);
      cells.push({ iso, completion, total: tasks.length, level });
    }

    this.root.innerHTML = `
      <article class="panel">
        <h3>Consistency Heatmap</h3>
        <p>One square per day. Darker green means higher productivity.</p>
        <div class="heatmap-grid">
          ${cells
            .map(
              (cell) =>
                `<div class="heat-cell" title="${cell.iso} | ${cell.total} tasks | ${cell.completion}%" style="background:${this.levelColor(
                  cell.level
                )}"></div>`
            )
            .join("")}
        </div>
      </article>
    `;
  }

  intensityLevel(completion) {
    if (completion >= 90) return 4;
    if (completion >= 70) return 3;
    if (completion >= 50) return 2;
    if (completion > 0) return 1;
    return 0;
  }

  levelColor(level) {
    if (level === 4) return "#16a34a";
    if (level === 3) return "#22c55e";
    if (level === 2) return "#4ade80";
    if (level === 1) return "#bbf7d0";
    return "rgba(148, 163, 184, 0.28)";
  }
}
