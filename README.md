# Assessment Platform Assessment System — Prototype

## How to Open

**Step 1** — Open the login page in your browser:
```
Double-click: system/index.html
```

**Step 2** — Click one of the three persona cards to log in.

**Step 3** — You'll land on the home dashboard for that role.

> You can also open `app.html` directly — it defaults to the Teacher (Raghav) view if no login session exists.

---

## What's Built

### Login Page (`index.html`)
- Three persona cards — click to enter as Teacher, School Admin, or System Admin
- Role is stored in `sessionStorage` and determines the entire app experience
- No role switcher visible after login

### Main Application (`app.html`)

#### Teacher View (Raghav Rohatgi · Grade 5 Maths)
| Screen | How to reach | What's there |
|---|---|---|
| **Home** | Default on login | Live test alert, action items, test glance strip, quick actions |
| **My Tests** | Sidebar · My Tests | Pipeline kanban (Draft→Ready→Scheduled→Live→Evaluating→Done), list view toggle, filters |
| **Create a Test** | Sidebar · Create a Test | 6-step wizard: Test type → Audience → Topics → Build method → Schedule → Review |
| **My Templates** | Sidebar · My Templates | Saved template cards + school templates, "Use in New Test" CTA |
| **Question Bank** | Sidebar · Question Bank | My Questions / School Bank / System Bank tabs, working search + filters |
| **Results & Analysis** | Sidebar · Results | Class avg, score distribution, **per-student table with clickable drill-down**, topics heatmap, question analysis |
| **My Students** | Sidebar · My Students | Class roster grid, click any student → history + topic accuracy + teacher notes |

#### School Admin View (Nita Kapoor)
| Screen | What's there |
|---|---|
| **Home** | School stats, live test summary, pending approval alert |
| **Teachers** | Teacher roster with test + eval activity |
| **Approvals** | Scope promotion queue — Approve / Reject per question |
| **School Reports** | Cross-class performance comparison |

#### System Admin View (Priya Mathur)
| Screen | What's there |
|---|---|
| **Home** | Programme banner (groups, schools, students, live tests), alert for toggled flags |
| **Feature Flags** | Full flag table — click status badge to cycle Enabled → Disabled → Hidden |
| **System Bank** | Question stats, bilingual gap callout, question list |

---

## Key Interactions

| Action | Result |
|---|---|
| Click a student row in Results | Opens response sheet modal (Q-by-Q breakdown) |
| Click a student card in My Students | Opens student detail (history, topic accuracy, teacher notes) |
| Complete Create a Test wizard | Test added to My Tests pipeline in the correct stage |
| Approve a promotion in Approvals | Card fades out, toast confirms |
| Cycle a feature flag (System Admin) | Status updates live in the table |
| Sign out | Clears session, returns to login |
| Browser back button | Works — hash routing is active |

---

## Personas

| Name | Role | Login |
|---|---|---|
| Raghav Rohatgi | Teacher · Grade 5 Maths | index.html → Teacher card |
| Nita Kapoor | School Admin | index.html → Admin card |
| Priya Mathur | System Admin | index.html → System Admin card |

---

## Spec Reference
Source specs: `competitive-testprep/specs/`
Plan: `prototype/SYSTEM-BUILD-PLAN.md`
