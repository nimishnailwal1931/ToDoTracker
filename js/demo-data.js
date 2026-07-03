import { Utils } from "./utils.js";

function makeTask(overrides) {
  return {
    id: Utils.uid("task"),
    title: "",
    description: "",
    category: "Other",
    priority: "medium",
    estimatedDuration: 30,
    actualDuration: 0,
    dueDate: "",
    dueTime: "",
    createdDate: Utils.todayISO(),
    completedDate: "",
    status: "pending",
    notes: "",
    tags: [],
    pinned: false,
    archived: false,
    recurring: { type: "none", customRule: "" },
    subtasks: [],
    sourceTaskId: "",
    plannedFor: "today",
    order: 0,
    ...overrides
  };
}

export function createDemoState() {
  const today = Utils.todayISO();
  const tomorrow = Utils.tomorrowISO();
  const yesterday = Utils.addDaysISO(today, -1);
  const twoDaysAgo = Utils.addDaysISO(today, -2);
  const threeDaysAgo = Utils.addDaysISO(today, -3);
  const fourDaysAgo = Utils.addDaysISO(today, -4);
  const fiveDaysAgo = Utils.addDaysISO(today, -5);
  const nextWeek = Utils.addDaysISO(today, 7);

  const tasks = [
    makeTask({
      title: "Ship Journey landing polish",
      description: "Refine dashboard hero, shortcuts and focus summary.",
      category: "Coding",
      priority: "high",
      estimatedDuration: 90,
      actualDuration: 80,
      dueDate: today,
      dueTime: "10:30",
      status: "completed",
      completedDate: today,
      tags: ["ui", "launch"],
      pinned: true,
      order: 0
    }),
    makeTask({
      title: "Deep work block",
      description: "Two uninterrupted focus cycles on roadmap items.",
      category: "Work",
      priority: "high",
      estimatedDuration: 120,
      dueDate: today,
      dueTime: "14:00",
      recurring: { type: "custom", customRule: "weekdays:mon,wed,fri" },
      tags: ["focus"],
      order: 1
    }),
    makeTask({
      title: "Strength workout",
      description: "45 minute full-body session.",
      category: "Fitness",
      priority: "medium",
      estimatedDuration: 45,
      dueDate: today,
      dueTime: "18:30",
      recurring: { type: "weekly", customRule: "" },
      tags: ["health"],
      order: 2
    }),
    makeTask({
      title: "Read 30 pages",
      description: "Continue current nonfiction book.",
      category: "Reading",
      priority: "medium",
      estimatedDuration: 35,
      dueDate: tomorrow,
      dueTime: "21:00",
      recurring: { type: "daily", customRule: "" },
      plannedFor: "tomorrow",
      tags: ["growth"],
      order: 0
    }),
    makeTask({
      title: "Plan sprint priorities",
      description: "Clarify top three goals before the next morning.",
      category: "Work",
      priority: "high",
      estimatedDuration: 25,
      dueDate: tomorrow,
      dueTime: "20:30",
      plannedFor: "tomorrow",
      tags: ["planning"],
      order: 1
    }),
    makeTask({
      title: "Weekly budget review",
      description: "Categorize expenses and update savings targets.",
      category: "Finance",
      priority: "medium",
      estimatedDuration: 40,
      dueDate: nextWeek,
      dueTime: "09:00",
      recurring: { type: "custom", customRule: "weeks:2" },
      plannedFor: "tomorrow",
      tags: ["money"],
      order: 2
    }),
    makeTask({
      title: "Morning mobility",
      description: "15-minute mobility and breathing reset.",
      category: "Health",
      priority: "low",
      estimatedDuration: 15,
      actualDuration: 15,
      dueDate: yesterday,
      status: "completed",
      completedDate: yesterday,
      recurring: { type: "daily", customRule: "" },
      order: 0
    }),
    makeTask({
      title: "API refactor",
      description: "Finished the request validation cleanup.",
      category: "Coding",
      priority: "high",
      estimatedDuration: 110,
      actualDuration: 130,
      dueDate: yesterday,
      status: "completed",
      completedDate: yesterday,
      tags: ["backend"],
      order: 1
    }),
    makeTask({
      title: "Inbox zero",
      description: "Processed outstanding email threads.",
      category: "Personal",
      priority: "low",
      estimatedDuration: 20,
      actualDuration: 15,
      dueDate: twoDaysAgo,
      status: "completed",
      completedDate: twoDaysAgo,
      order: 0
    }),
    makeTask({
      title: "Run 5 km",
      description: "Easy pace recovery run.",
      category: "Fitness",
      priority: "medium",
      estimatedDuration: 35,
      actualDuration: 37,
      dueDate: threeDaysAgo,
      status: "completed",
      completedDate: threeDaysAgo,
      order: 0
    }),
    makeTask({
      title: "Read architecture chapter",
      description: "Summarize key patterns into notes.",
      category: "Study",
      priority: "medium",
      estimatedDuration: 50,
      actualDuration: 55,
      dueDate: fourDaysAgo,
      status: "completed",
      completedDate: fourDaysAgo,
      order: 0
    }),
    makeTask({
      title: "Research design references",
      description: "Collect examples for next iteration visuals.",
      category: "Work",
      priority: "medium",
      estimatedDuration: 60,
      dueDate: fiveDaysAgo,
      status: "pending",
      tags: ["design"],
      order: 0
    })
  ];

  return {
    version: 1,
    tasks,
    dayLogs: {
      [today]: {
        mood: "😀",
        hoursWorked: 6.5,
        readingPages: 18,
        workout: "Mobility reset",
        journal: "The day felt focused and intentional. Planning tomorrow early reduced friction.",
        highlights: "Finished dashboard polish and tightened task flows.",
        lessonsLearned: "Front-load the hardest work block before notifications start."
      },
      [yesterday]: {
        mood: "🙂",
        hoursWorked: 7,
        readingPages: 24,
        workout: "Upper-body strength",
        journal: "Stayed steady and avoided context switching.",
        highlights: "Closed the API refactor and cleaned up state handling.",
        lessonsLearned: "Smaller commits made debugging much faster."
      },
      [twoDaysAgo]: {
        mood: "😀",
        hoursWorked: 5.5,
        readingPages: 16,
        workout: "Walk",
        journal: "A lighter day, but still consistent.",
        highlights: "Cleared personal admin and regained mental bandwidth.",
        lessonsLearned: "Low-intensity days still matter for streaks."
      },
      [threeDaysAgo]: {
        mood: "🙂",
        hoursWorked: 6,
        readingPages: 10,
        workout: "Run 5 km",
        journal: "Exercise improved the afternoon concentration window.",
        highlights: "Completed the run and a key review session.",
        lessonsLearned: "Movement is often the fastest reset."
      },
      [fourDaysAgo]: {
        mood: "😀",
        hoursWorked: 6.2,
        readingPages: 30,
        workout: "Core session",
        journal: "Good rhythm across learning and delivery.",
        highlights: "Finished the chapter and captured practical notes.",
        lessonsLearned: "Writing down takeaways turns reading into leverage."
      }
    },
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
      lastRolloverDate: today,
      quoteSeed: 2
    }
  };
}
