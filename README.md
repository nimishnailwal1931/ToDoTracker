# Journey

Track your tasks. Measure your growth.

Journey is a production-grade productivity journal built with HTML5, CSS3, and vanilla JavaScript. It combines planning, execution, reflection, and long-term analytics in a single installable PWA.

## Highlights

- Dashboard with streaks, completion stats, weekly productivity, and upcoming tasks
- Dedicated Today's Tasks and Tomorrow Planner workflows
- Full task lifecycle: add, edit, delete, duplicate, complete, undo, pin, archive, subtasks, recurring, drag-and-drop reorder
- Instant search, filters, and sorting
- Calendar with month/week/day views and daily reflection entries
- Journey timeline cards for long-term review
- GitHub-style productivity heatmap
- Analytics with Chart.js for daily, weekly, monthly, and category trends
- Achievement system for milestone tracking
- Settings for theme, accent color, notifications, category management, and data backup/restore
- Demo workspace loader and isolated `?demo=1` mode for fast showcasing
- Local-first architecture via Storage abstraction (no direct localStorage usage in feature modules)
- PWA support with manifest + service worker for installability and offline caching

## Installation

1. Clone or download the project.
2. Serve the `journey` directory with a static server (recommended for service worker and modules).

Example with Node:

```bash
npx serve ./journey
```

3. Open the served URL in your browser.
4. Optionally install as a PWA from the browser install prompt.

## Deploy on GitHub Pages

1. Initialize git in this folder and create the first commit:

  cd /Users/nimishnailwal/ToDoList/journey
  git init
  git add .
  git commit -m "Initial commit"

2. Create an empty GitHub repository (for example: journey).

3. Connect and push:

  git branch -M main
  git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
  git push -u origin main

4. In GitHub repository settings, enable Pages with source set to GitHub Actions.

5. The workflow file at .github/workflows/deploy-pages.yml will deploy automatically on every push to main.

Demo mode:

- Open `/index.html?demo=1` to launch an isolated sample workspace with realistic data.

## Folder Structure

```text
journey/
  index.html
  manifest.json
  service-worker.js
  README.md
  css/
    style.css
    dashboard.css
    calendar.css
    timeline.css
    responsive.css
    animations.css
  js/
    app.js
    storage.js
    tasks.js
    calendar.js
    dashboard.js
    charts.js
    timeline.js
    heatmap.js
    achievements.js
    settings.js
    notifications.js
    utils.js
  assets/
    icons/
      icon.svg
    images/
```

## Data Model

Every task stores:

- `id`, `title`, `description`, `category`, `priority`
- `estimatedDuration`, `actualDuration`, `dueDate`, `dueTime`
- `createdDate`, `completedDate`, `status`, `notes`, `tags`
- `pinned`, `archived`, `recurring`, `subtasks`, `plannedFor`, `order`

Daily logs store:

- `journal`, `mood`, `hoursWorked`, `readingPages`, `workout`, `highlights`, `lessonsLearned`

## Accessibility

- Keyboard-navigable controls
- ARIA labels on task lists and major controls
- Strong contrast in both light and dark themes
- Visible focus states across interactive elements
- Keyboard shortcuts: `N` for new task, `/` to focus search, `Esc` to close the mobile sidebar

## Custom Recurrence Rules

- `every 3 days`
- `weeks:2`
- `months:1`
- `weekdays:mon,wed,fri`

## Tests

Run the core logic tests with:

```bash
npm test
```

## Future Roadmap

- Advanced timeline filters (mood, score ranges, tags)
- Better drag-and-drop touch support on mobile
- Optional encrypted backup files
- Data sync option with user-provided cloud target

## Notes

- This app is local-first and stores all data in the browser.
- Use Export JSON for long-term backups and migration between devices.
