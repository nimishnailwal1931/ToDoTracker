export class Achievements {
  constructor(root, state) {
    this.root = root;
    this.state = state;
  }

  render() {
    const metrics = this.metrics();
    const defs = [
      { id: "first_task", label: "First Task", unlocked: metrics.totalTasks >= 1 },
      { id: "streak_7", label: "7 Day Streak", unlocked: metrics.currentStreak >= 7 },
      { id: "streak_30", label: "30 Day Streak", unlocked: metrics.currentStreak >= 30 },
      { id: "tasks_100", label: "100 Tasks", unlocked: metrics.completedTasks >= 100 },
      { id: "tasks_500", label: "500 Tasks", unlocked: metrics.completedTasks >= 500 },
      { id: "tasks_1000", label: "1000 Tasks", unlocked: metrics.completedTasks >= 1000 },
      { id: "perfect_week", label: "Perfect Week", unlocked: metrics.perfectWeeks >= 1 },
      { id: "perfect_month", label: "Perfect Month", unlocked: metrics.perfectMonths >= 1 },
      { id: "book_worm", label: "Book Worm", unlocked: metrics.readingPages >= 500 },
      { id: "gym_hero", label: "Gym Hero", unlocked: metrics.workoutDays >= 40 },
      { id: "coding_master", label: "Coding Master", unlocked: metrics.codingTasks >= 200 }
    ];

    this.root.innerHTML = `
      <div class="section-head">
        <h3>Achievements</h3>
        <p>Milestones earned through long-term consistency.</p>
      </div>
      <div class="task-list">
        ${defs
          .map(
            (item) => `
              <article class="task-card" aria-label="${item.label}">
                <div class="task-top">
                  <h4>${item.label}</h4>
                  <span class="badge">${item.unlocked ? "Unlocked" : "Locked"}</span>
                </div>
                <p>${item.unlocked ? "Achievement earned." : "Keep building momentum."}</p>
              </article>
            `
          )
          .join("")}
      </div>
    `;
  }

  metrics() {
    const totalTasks = this.state.tasks.length;
    const completedTasks = this.state.tasks.filter((task) => task.status === "completed").length;
    const codingTasks = this.state.tasks.filter(
      (task) => task.category.toLowerCase() === "coding" && task.status === "completed"
    ).length;

    const dayLogs = Object.values(this.state.dayLogs);
    const readingPages = dayLogs.reduce((acc, log) => acc + (Number(log.readingPages) || 0), 0);
    const workoutDays = dayLogs.filter((log) => log.workout).length;

    const completionByWeek = {};
    const completionByMonth = {};
    this.state.tasks.forEach((task) => {
      const key = task.dueDate || task.createdDate;
      if (!key) return;
      const date = new Date(key);
      const week = `${date.getFullYear()}-W${this.weekNumber(date)}`;
      const month = `${date.getFullYear()}-${date.getMonth() + 1}`;
      if (!completionByWeek[week]) completionByWeek[week] = [];
      if (!completionByMonth[month]) completionByMonth[month] = [];
      completionByWeek[week].push(task);
      completionByMonth[month].push(task);
    });

    const perfectWeeks = Object.values(completionByWeek).filter((weekTasks) => {
      return weekTasks.length && weekTasks.every((task) => task.status === "completed");
    }).length;

    const perfectMonths = Object.values(completionByMonth).filter((monthTasks) => {
      return monthTasks.length && monthTasks.every((task) => task.status === "completed");
    }).length;

    return {
      totalTasks,
      completedTasks,
      codingTasks,
      readingPages,
      workoutDays,
      perfectWeeks,
      perfectMonths,
      currentStreak: this.currentStreak()
    };
  }

  currentStreak() {
    const grouped = this.state.tasks.reduce((acc, task) => {
      const key = task.dueDate || task.createdDate;
      if (!key) return acc;
      if (!acc[key]) acc[key] = [];
      acc[key].push(task);
      return acc;
    }, {});

    let streak = 0;
    const cursor = new Date();

    while (true) {
      const key = cursor.toISOString().slice(0, 10);
      const day = grouped[key] || [];
      if (day.length && day.every((task) => task.status === "completed" || task.archived)) {
        streak += 1;
        cursor.setDate(cursor.getDate() - 1);
      } else {
        break;
      }
    }

    return streak;
  }

  weekNumber(date) {
    const firstJan = new Date(date.getFullYear(), 0, 1);
    const millis = date - firstJan;
    return Math.ceil((millis / 86400000 + firstJan.getDay() + 1) / 7);
  }
}
