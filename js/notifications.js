import { Utils } from "./utils.js";

export class NotificationService {
  constructor(state) {
    this.state = state;
    this.timer = null;
  }

  start() {
    if (!this.state.settings.notifications) return;
    if (!("Notification" in window) || Notification.permission !== "granted") return;

    this.stop();
    this.timer = setInterval(() => {
      this.checkDueTasks();
    }, 5 * 60 * 1000);
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  checkDueTasks() {
    const now = new Date();
    const today = Utils.todayISO();

    const dueSoon = this.state.tasks.filter((task) => {
      if (task.status === "completed" || task.archived) return false;
      if (task.dueDate !== today || !task.dueTime) return false;
      const due = new Date(`${task.dueDate}T${task.dueTime}:00`);
      const diffMinutes = (due - now) / 60000;
      return diffMinutes > 0 && diffMinutes <= 30;
    });

    dueSoon.forEach((task) => {
      new Notification("Journey Reminder", {
        body: `${task.title} is due at ${task.dueTime}`
      });
    });
  }
}
