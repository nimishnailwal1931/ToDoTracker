import { Utils } from "./utils.js";

export class Analytics {
  constructor(root, state) {
    this.root = root;
    this.state = state;
    this.charts = [];
  }

  destroyCharts() {
    this.charts.forEach((chart) => chart.destroy());
    this.charts = [];
  }

  render() {
    this.destroyCharts();

    this.root.innerHTML = `
      <div class="section-head">
        <h3>Analytics</h3>
        <p>Daily, weekly and monthly trends for your consistency journey.</p>
      </div>
      <div class="content-grid-2">
        <article class="panel"><canvas id="chart-daily" height="180"></canvas></article>
        <article class="panel"><canvas id="chart-weekly" height="180"></canvas></article>
      </div>
      <div class="content-grid-2">
        <article class="panel"><canvas id="chart-monthly" height="180"></canvas></article>
        <article class="panel"><canvas id="chart-category" height="180"></canvas></article>
      </div>
      <article class="panel" id="analytics-insights"></article>
    `;

    this.renderCharts();
    this.renderInsights();
  }

  renderCharts() {
    const byDay = this.groupByDate();
    const dayLabels = Object.keys(byDay).slice(-14);
    const dayValues = dayLabels.map((day) => Utils.calculateCompletion(byDay[day]));

    this.charts.push(
      new Chart(document.getElementById("chart-daily"), {
        type: "line",
        data: {
          labels: dayLabels,
          datasets: [
            {
              label: "Daily Completion %",
              data: dayValues,
              tension: 0.28,
              borderColor: "#4F46E5",
              backgroundColor: "rgba(79, 70, 229, 0.2)",
              fill: true
            }
          ]
        }
      })
    );

    const weekly = this.groupByWeek();
    this.charts.push(
      new Chart(document.getElementById("chart-weekly"), {
        type: "bar",
        data: {
          labels: weekly.labels,
          datasets: [
            {
              label: "Weekly Completion %",
              data: weekly.values,
              backgroundColor: "rgba(34, 197, 94, 0.75)"
            }
          ]
        }
      })
    );

    const monthly = this.groupByMonth();
    this.charts.push(
      new Chart(document.getElementById("chart-monthly"), {
        type: "bar",
        data: {
          labels: monthly.labels,
          datasets: [
            {
              label: "Monthly Completion %",
              data: monthly.values,
              backgroundColor: "rgba(245, 158, 11, 0.75)"
            }
          ]
        }
      })
    );

    const category = this.categoryBreakdown();
    this.charts.push(
      new Chart(document.getElementById("chart-category"), {
        type: "doughnut",
        data: {
          labels: category.labels,
          datasets: [
            {
              label: "Task Distribution",
              data: category.values,
              backgroundColor: ["#4F46E5", "#22C55E", "#F59E0B", "#EF4444", "#06B6D4", "#14B8A6", "#A855F7"]
            }
          ]
        }
      })
    );
  }

  renderInsights() {
    const byDay = this.groupByDate();
    const entries = Object.entries(byDay);
    const avgCompletion = entries.length
      ? Math.round(entries.reduce((acc, [, tasks]) => acc + Utils.calculateCompletion(tasks), 0) / entries.length)
      : 0;

    const productiveDay = entries
      .map(([date, tasks]) => ({ date, value: Utils.calculateCompletion(tasks) }))
      .sort((a, b) => b.value - a.value)[0];

    const categoryStats = this.state.tasks.reduce((acc, task) => {
      if (!acc[task.category]) acc[task.category] = { done: 0, total: 0 };
      acc[task.category].total += 1;
      if (task.status === "completed") acc[task.category].done += 1;
      return acc;
    }, {});

    const productiveCategory = Object.entries(categoryStats)
      .map(([name, stat]) => ({ name, pct: stat.total ? (stat.done / stat.total) * 100 : 0 }))
      .sort((a, b) => b.pct - a.pct)[0];

    const insight = document.getElementById("analytics-insights");
    if (!insight) return;
    insight.innerHTML = `
      <h3>Key Insights</h3>
      <div class="list-plain">
        <div class="list-item"><span>Average Completion</span><strong>${avgCompletion}%</strong></div>
        <div class="list-item"><span>Most Productive Day</span><strong>${productiveDay?.date ?? "N/A"}</strong></div>
        <div class="list-item"><span>Most Productive Category</span><strong>${productiveCategory?.name ?? "N/A"}</strong></div>
      </div>
    `;
  }

  groupByDate() {
    return this.state.tasks.reduce((acc, task) => {
      const key = task.dueDate || task.createdDate;
      if (!key) return acc;
      if (!acc[key]) acc[key] = [];
      acc[key].push(task);
      return acc;
    }, {});
  }

  groupByWeek() {
    const map = {};
    for (const task of this.state.tasks) {
      const d = new Date(task.dueDate || task.createdDate);
      if (Number.isNaN(d.getTime())) continue;
      const start = Utils.startOfWeek(d).toISOString().slice(0, 10);
      if (!map[start]) map[start] = [];
      map[start].push(task);
    }

    const labels = Object.keys(map).sort().slice(-8);
    return {
      labels,
      values: labels.map((label) => Utils.calculateCompletion(map[label]))
    };
  }

  groupByMonth() {
    const map = {};
    for (const task of this.state.tasks) {
      const d = new Date(task.dueDate || task.createdDate);
      if (Number.isNaN(d.getTime())) continue;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      if (!map[key]) map[key] = [];
      map[key].push(task);
    }

    const labels = Object.keys(map).sort().slice(-12);
    return {
      labels,
      values: labels.map((label) => Utils.calculateCompletion(map[label]))
    };
  }

  categoryBreakdown() {
    const categories = this.state.tasks.reduce((acc, task) => {
      acc[task.category] = (acc[task.category] || 0) + 1;
      return acc;
    }, {});

    const labels = Object.keys(categories);
    return {
      labels: labels.length ? labels : ["No tasks"],
      values: labels.length ? labels.map((label) => categories[label]) : [1]
    };
  }
}
