import test from "node:test";
import assert from "node:assert/strict";

import { Storage } from "../js/storage.js";
import { TaskService } from "../js/tasks.js";
import { createDemoState } from "../js/demo-data.js";
import { Utils } from "../js/utils.js";

function createState() {
  return new Storage("journey.test").createDefaultState();
}

test("custom recurrence supports interval syntax", () => {
  const state = createState();
  const service = new TaskService(state, () => {});
  const baseDate = "2026-07-03";

  assert.equal(service.nextRecurringDate(baseDate, { type: "custom", customRule: "every 3 days" }), "2026-07-06");
  assert.equal(service.nextRecurringDate(baseDate, { type: "custom", customRule: "weeks:2" }), "2026-07-17");
});

test("custom recurrence supports weekday sets", () => {
  const state = createState();
  const service = new TaskService(state, () => {});

  assert.equal(
    service.nextRecurringDate("2026-07-03", { type: "custom", customRule: "weekdays:mon,wed,fri" }),
    "2026-07-06"
  );
});

test("completing recurring task creates one follow-up instance", () => {
  const state = createState();
  const service = new TaskService(state, () => {});
  const today = Utils.todayISO();
  const task = service.add({
    title: "Read",
    dueDate: today,
    plannedFor: "today",
    recurring: { type: "custom", customRule: "days:2" }
  });

  service.complete(task.id);
  service.undoComplete(task.id);
  service.complete(task.id);

  const followUps = state.tasks.filter((entry) => entry.sourceTaskId === task.id);
  assert.equal(followUps.length, 1);
  assert.equal(followUps[0].dueDate, Utils.addDaysISO(today, 2));
});

test("future-dated tasks cannot be completed early", () => {
  const state = createState();
  const service = new TaskService(state, () => {});
  const futureDate = Utils.addDaysISO(Utils.todayISO(), 3);
  const task = service.add({
    title: "Future task",
    dueDate: futureDate,
    plannedFor: "tomorrow"
  });

  const eligibility = service.canComplete(task);
  assert.equal(eligibility.allowed, false);
  assert.match(eligibility.reason, /cannot be completed early/i);

  const result = service.complete(task.id);
  assert.equal(result, null);
  assert.equal(service.findById(task.id)?.status, "pending");
});

test("removeCompleted deletes only completed tasks in the chosen plan", () => {
  const state = createState();
  const service = new TaskService(state, () => {});

  service.add({ title: "Today done", plannedFor: "today" });
  service.add({ title: "Today pending", plannedFor: "today" });
  service.add({ title: "Tomorrow done", plannedFor: "tomorrow" });

  state.tasks[0].status = "completed";
  state.tasks[0].completedDate = Utils.todayISO();
  state.tasks[2].status = "completed";
  state.tasks[2].completedDate = Utils.todayISO();

  const removed = service.removeCompleted("today");
  assert.equal(removed, 1);
  assert.equal(state.tasks.some((task) => task.title === "Today done"), false);
  assert.equal(state.tasks.some((task) => task.title === "Today pending"), true);
  assert.equal(state.tasks.some((task) => task.title === "Tomorrow done"), true);
});

test("removeCompletedByDate deletes completed tasks only for the target day", () => {
  const state = createState();
  const service = new TaskService(state, () => {});
  const dayA = Utils.todayISO();
  const dayB = Utils.addDaysISO(dayA, -1);

  service.add({ title: "A done", dueDate: dayA, plannedFor: "today" });
  service.add({ title: "A pending", dueDate: dayA, plannedFor: "today" });
  service.add({ title: "B done", dueDate: dayB, plannedFor: "today" });

  state.tasks[0].status = "completed";
  state.tasks[0].completedDate = dayA;
  state.tasks[2].status = "completed";
  state.tasks[2].completedDate = dayB;

  const removed = service.removeCompletedByDate(dayA);
  assert.equal(removed, 1);
  assert.equal(state.tasks.some((task) => task.title === "A done"), false);
  assert.equal(state.tasks.some((task) => task.title === "A pending"), true);
  assert.equal(state.tasks.some((task) => task.title === "B done"), true);
});

test("search matches metadata like priority, status and category", () => {
  const state = createState();
  const service = new TaskService(state, () => {});

  service.add({ title: "Ship feature", category: "Coding", priority: "high", plannedFor: "today" });
  state.tasks[0].status = "completed";
  state.tasks[0].completedDate = Utils.todayISO();

  assert.equal(service.query({ plan: "today", search: "high", status: "all" }).length, 1);
  assert.equal(service.query({ plan: "today", search: "coding", status: "all" }).length, 1);
  assert.equal(service.query({ plan: "today", search: "completed", status: "all" }).length, 1);
});

test("storage migration normalizes string recurrence values", () => {
  const storage = new Storage("journey.test");
  const migrated = storage.migrate({
    tasks: [
      {
        id: "a",
        title: "Legacy task",
        recurring: "weekly"
      }
    ]
  });

  assert.deepEqual(migrated.tasks[0].recurring, { type: "weekly", customRule: "" });
});

test("demo state seeds meaningful data", () => {
  const demo = createDemoState();
  assert.ok(demo.tasks.length >= 10);
  assert.ok(Object.keys(demo.dayLogs).length >= 4);
  assert.equal(demo.settings.lastRolloverDate, Utils.todayISO());
});
