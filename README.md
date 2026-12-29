# Life LMS

**A personal operating system for a full-time job plus everything else.** It combines a task board, a quarterly roadmap, a focus timer and learning tools in one daily home screen.

> Status: private, v1 in daily use. Proprietary code owned by my LLC, all rights reserved.

## Why I built it

I work full time in KYC technology at a global bank. Alongside that, I'm studying for the CFA and the GRE, running a job search, building a wealth app under my own LLC, and starting a content channel. I tried Notion, a paper planner and three to-do apps. None of them answered the question I actually had every morning:

> *Given everything I'm carrying, what is the one thing to do next, and am I actually learning it or just checking it off?*

Task apps track what's done. Learning platforms like Canvas track whether you understood it. I wanted both in one place, organized around the areas of my life rather than courses, and quick enough to update from a single sentence.

## What it does

| Feature | Why it exists |
|---|---|
| **Daily home screen** | Shows today's few must-dos, the focus timer and urgency at a glance (red, amber, green), so I don't plan from scratch every morning |
| **Spaces** | One space per life area (career, study, business, health, people). Goals and tasks live inside each space |
| **Quarter roadmap + weekly board** | Breaks quarter goals into weekly cards I can drag between columns |
| **Quick updates** | I type "quant done, took 70 min, skipped gym" and AI updates the task list and re-plans the week |
| **Pomodoro focus timer** | Choose your own session length. Breaks are protected time, not dead time |
| **Feynman checks (typed or spoken)** | After studying, I explain the concept in plain words and get feedback on what I missed. This is the "am I actually learning it" test |
| **Repeat reviews (1, 7, 30 days)** | Concepts come back on a spaced-repetition schedule so they stick |
| **Linked notes ("second brain")** | Notes link to tasks, concepts and each other |
| **Activity history + backup** | Every change is logged. Export and restore as a zip |

## Product decisions

- **Home screen first.** The first screen answers "what now?", not "here is everything". A daily cockpit beat a dashboard full of charts.
- **Red keeps its meaning.** Only real deadlines turn red. A missed daily habit never does, so red stays a signal and doesn't become noise.
- **No grades.** Early versions had coursework-style scores. They felt like school, so I removed them and organized work into spaces.
- **Muted palette.** v0 was too colorful to live with all day, so v1 uses muted pastels and saves color for urgency.
- **Update in one sentence.** If logging progress takes more than a few seconds, I stop doing it. AI turns a sentence into structured task changes.

## How it's built

- **Front end:** vanilla JavaScript, HTML and CSS. No framework and no build step.
  - `core.js`: dates, schedules, one-line task entry, review intervals, zip backup. Pure logic, no page or storage code.
  - `app.js`: views (home, plan, board, mastery, notes), dialogs, drag and drop, the timer.
  - `style.css`: layout, muted theme, urgency colors.
- **Data:** nine collections (spaces, goals, periods, tasks, log, notes, concepts, activity, settings) with live sync across devices.
- **AI:** quick updates and Feynman feedback call a language model and return structured JSON that the app applies to the task list.
- **Built with AI:** I designed the product and wrote the specs, and built it with Claude as an AI pair programmer, iterating from v0 to v1 against my own daily use.

### Running it

v1 runs as a Claude artifact, which provides the data store, AI and dictation through `window.claude`. Outside that runtime, the app shows a "can't load here" screen. A standalone version with local storage is on the roadmap.

## Roadmap

- [ ] Planned versus actual time report
- [ ] Phone reminders
- [ ] Calendar sync
- [ ] Standalone mode with local storage
- [ ] First outside testers (working professionals)

## What I learned

- **Habit apps fail on friction, not features.** The quick-update sentence mattered more than any screen.
- **Measure learning, not completion.** Feynman checks showed me that "done" and "understood" are different metrics. I now treat them as separate KPIs.
- **Design for the bad day.** The home screen shows three essentials on hard days, so the plan bends instead of breaking.
