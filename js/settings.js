import { Utils } from "./utils.js";

export class SettingsView {
  constructor(root, state, saveState, renderAll, importState, loadDemoState, notify) {
    this.root = root;
    this.state = state;
    this.saveState = saveState;
    this.renderAll = renderAll;
    this.importState = importState;
    this.loadDemoState = loadDemoState;
    this.notify = notify;
  }

  render() {
    this.root.innerHTML = `
      <div class="section-head">
        <h3>Settings</h3>
        <p>Customize the app, notifications, and backup options.</p>
      </div>
      <div class="content-grid-2">
        <article class="panel">
          <h4>Appearance</h4>
          <label>
            Theme
            <select id="setting-theme">
              <option value="system">System</option>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </label>
          <label>
            Accent Color
            <input id="setting-accent" type="color" value="${this.state.settings.accentColor}" />
          </label>
          <button class="primary-btn ripple" id="save-appearance">Save Appearance</button>
        </article>

        <article class="panel">
          <h4>Notifications</h4>
          <p>Enable browser notifications for due tasks.</p>
          <button class="ghost-btn" id="request-notifications">Enable Notifications</button>
        </article>
      </div>
      <div class="content-grid-2">
        <article class="panel">
          <h4>Backup & Restore</h4>
          <div class="inline-actions">
            <button class="ghost-btn" id="export-json">Export JSON</button>
            <button class="ghost-btn" id="export-csv">Export CSV</button>
            <label class="ghost-btn" for="import-json">Import JSON</label>
            <input id="import-json" type="file" accept="application/json" hidden />
          </div>
        </article>
        <article class="panel">
          <h4>Demo Workspace</h4>
          <p>Load a realistic sample dataset to explore Journey end to end.</p>
          <div class="inline-actions">
            <button class="primary-btn" id="load-demo-data">Load Demo Data</button>
          </div>
        </article>
      </div>
      <div class="content-grid-2">
        <article class="panel">
          <h4>Categories</h4>
          <p>Add custom categories for better organization.</p>
          <div class="inline-actions">
            <input id="new-category" placeholder="e.g. Language" />
            <button class="primary-btn" id="add-category">Add</button>
          </div>
          <div class="list-plain" id="category-list"></div>
        </article>
        <article class="panel">
          <h4>Custom Recurrence Syntax</h4>
          <div class="list-plain">
            <div class="list-item"><span>Every 3 days</span><strong>every 3 days</strong></div>
            <div class="list-item"><span>Every 2 weeks</span><strong>weeks:2</strong></div>
            <div class="list-item"><span>Weekday set</span><strong>weekdays:mon,wed,fri</strong></div>
          </div>
        </article>
      </div>
    `;

    const themeSelect = this.root.querySelector("#setting-theme");
    themeSelect.value = this.state.settings.theme;

    this.renderCategoryList();
    this.wireEvents();
  }

  wireEvents() {
    this.root.querySelector("#save-appearance")?.addEventListener("click", () => {
      const theme = this.root.querySelector("#setting-theme").value;
      const accentColor = this.root.querySelector("#setting-accent").value;
      this.state.settings.theme = theme;
      this.state.settings.accentColor = accentColor;
      this.saveState();
      this.applyAppearance();
      this.renderAll();
      this.notify?.("Appearance updated", "success");
    });

    this.root.querySelector("#request-notifications")?.addEventListener("click", async () => {
      if (!("Notification" in window)) {
        window.alert("Notifications are not supported in this browser.");
        return;
      }
      const result = await Notification.requestPermission();
      this.state.settings.notifications = result === "granted";
      this.saveState();
      this.notify?.(result === "granted" ? "Notifications enabled" : "Notifications not enabled", "info");
    });

    this.root.querySelector("#export-json")?.addEventListener("click", () => this.exportJSON());
    this.root.querySelector("#export-csv")?.addEventListener("click", () => this.exportCSV());
    this.root.querySelector("#import-json")?.addEventListener("change", (event) => this.importJSON(event));
    this.root.querySelector("#load-demo-data")?.addEventListener("click", () => this.loadDemoState());

    this.root.querySelector("#add-category")?.addEventListener("click", () => {
      const input = this.root.querySelector("#new-category");
      const value = Utils.sanitizeText(input.value);
      if (!value) return;
      if (!this.state.categories.includes(value)) {
        this.state.categories.push(value);
        this.saveState();
        this.render();
        this.notify?.("Category added", "success");
      }
      input.value = "";
    });
  }

  renderCategoryList() {
    const container = this.root.querySelector("#category-list");
    container.innerHTML = this.state.categories
      .map(
        (cat) => `
          <div class="list-item">
            <span>${cat}</span>
          </div>
        `
      )
      .join("");
  }

  applyAppearance() {
    const root = document.documentElement;
    const theme = this.state.settings.theme;
    if (theme === "system") {
      const dark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      root.dataset.theme = dark ? "dark" : "light";
    } else {
      root.dataset.theme = theme;
    }

    const accentHex = this.state.settings.accentColor || "#4F46E5";
    root.style.setProperty("--color-primary", accentHex);

    const rgb = this.hexToRgb(accentHex);
    if (rgb) {
      root.style.setProperty("--accent-rgb", `${rgb.r}, ${rgb.g}, ${rgb.b}`);
    }
  }

  exportJSON() {
    const blob = new Blob([JSON.stringify(this.state, null, 2)], { type: "application/json" });
    this.download(blob, `journey-backup-${Utils.todayISO()}.json`);
    this.notify?.("JSON export created", "success");
  }

  exportCSV() {
    const headers = [
      "id",
      "title",
      "category",
      "priority",
      "status",
      "dueDate",
      "plannedFor",
      "estimatedDuration",
      "actualDuration",
      "tags"
    ];

    const rows = this.state.tasks.map((task) =>
      [
        task.id,
        task.title,
        task.category,
        task.priority,
        task.status,
        task.dueDate,
        task.plannedFor,
        task.estimatedDuration,
        task.actualDuration,
        (task.tags || []).join("|")
      ]
        .map((value) => Utils.csvEscape(value))
        .join(",")
    );

    const csv = `${headers.join(",")}\n${rows.join("\n")}`;
    const blob = new Blob([csv], { type: "text/csv" });
    this.download(blob, `journey-tasks-${Utils.todayISO()}.csv`);
    this.notify?.("CSV export created", "success");
  }

  async importJSON(event) {
    const [file] = event.target.files || [];
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);

      if (!parsed || typeof parsed !== "object") throw new Error("Invalid file");
      this.importState(parsed);
      this.notify?.("Import completed successfully", "success");
    } catch (error) {
      console.error(error);
      this.notify?.("Could not import JSON file", "error");
    } finally {
      event.target.value = "";
    }
  }

  download(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  }

  hexToRgb(hex) {
    const clean = hex.replace("#", "");
    if (clean.length !== 6) return null;
    return {
      r: Number.parseInt(clean.slice(0, 2), 16),
      g: Number.parseInt(clean.slice(2, 4), 16),
      b: Number.parseInt(clean.slice(4, 6), 16)
    };
  }
}
