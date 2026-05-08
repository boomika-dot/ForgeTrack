# ForgeTrack — Mark Attendance Screen Overhaul
**Phase:** P3.2 (continuation)
**Skill refs:** `SKILL_build_forgetrack.md`, `ForgeTrack_Spec_Sheet.md §F1, §6.1, §6.2.5`, `ForgeTrack_Design_System.md §11.3, §4, §5, §6, §8`

> **Instructions for Antigravity:** This prompt is a single consolidated task list. Work through every fix in order — do not skip any item, do not refactor unrelated code. After each fix, check the acceptance condition listed at the end of that fix's section before moving to the next. All design token values must come from `ForgeTrack_Design_System.md §2` — no hardcoded hex. All Supabase writes use `upsert`, not `insert` (Skill §10 anti-pattern).

---

## Context — What Already Exists

The Mark Attendance screen is partially built. The following are working:
- Date selection via a calendar component
- Session info card (shows topic, type, duration when date is selected)
- Basic student list render

The following **do not work or need redesign** — they are described below as Fix 1–7.

---

## Fix 1 — Main Page Layout: Replace Empty Space with Session History Panel

**Problem:** The main `/attendance` page has dead whitespace below the date picker. This space is wasted. Per Spec §F1 and the mentor's workflow, the primary landing state of the page should be a browsable list of all past sessions — not a blank screen waiting for a date input.

**What to build:**

Rebuild the `/attendance` page layout into two zones:

### Zone A — Sessions Panel (full width, top)
A card containing all past sessions in a **dual-view panel** (the user can switch between Grid view and Table/List view using a toggle in the card's top-right corner — two icon buttons: `LayoutGrid` and `List` from `lucide-react`).

**Table/List view** (default):
- Columns: `Date` (mono font, `--font-mono`) · `Topic` · `Type` (pill) · `Duration` · `Attendance` (present/total as `22/25` in tabular-nums) · `Actions`
- `Actions` column: one "View / Edit" button per row (`text-caption`, `--accent-glow` color, no background)
- Sort by date descending by default (newest first)
- Clicking any row opens the attendance marking flow for that session (described in Fix 6)
- Empty state: centered icon (`CalendarX` from lucide) + "No sessions yet" text in `text-body --text-tertiary`

**Grid view:**
- 3-column grid (2-col tablet, 1-col mobile) of session cards
- Each card: date (mono, `text-caption`, `--text-tertiary`), topic (`text-h3`), type pill, attendance mini-bar (a small `--success-fg` filled bar showing percentage), "Mark / View" button at bottom of card

**Query:**
```js
const { data: sessions } = await supabase
  .from('sessions')
  .select(`
    id, date, topic, type, duration,
    attendance(count),
    attendance(status)
  `)
  .order('date', { ascending: false });
```
Compute `presentCount` and `totalCount` per session client-side from the joined attendance rows.

### Zone B — Quick-Mark Panel (slides in from the right on md+, stacks below on mobile)
This zone is **hidden by default** and only appears when the user clicks "Mark / View" on a session (see Fix 6 for the full flow). On mobile it takes the full screen. On desktop it is a right-side panel (400px fixed width) that slides in using a CSS `transform: translateX` transition (duration: 220ms, ease-out).

**✓ Acceptance:** `/attendance` loads and shows a sessions table with real data from Supabase. Grid/list toggle works. Empty state renders when sessions table is empty.

---

## Fix 2 — Create Session Button Alignment

**Problem:** The "Create Session" button inside the create-session form box is misaligned (likely a flex layout issue causing it to drift left or overflow).

**Fix:** In the create-session form (wherever it currently lives), locate the button row and apply:

```jsx
// Button row wrapper
<div className="flex items-center justify-end gap-3 pt-4 border-t border-border-subtle">
  <button type="button" onClick={onCancel} /* Cancel */ />
  <button type="button" onClick={handleSubmit} /* Create Session */ />
</div>
```

Rules:
- `justify-end` — buttons flush right
- `gap-3` (12px) between Cancel and Create
- `pt-4` (16px) top padding, `border-t border-border-subtle` separator line above the button row
- Cancel = secondary button style (transparent bg, `--border-default` border, `--text-secondary` text)
- Create = primary button style (`--accent-glow` bg, white text, `--radius-md`)
- Neither button uses `type="submit"` — use `onClick` only (Skill §10 anti-pattern: no `<form onSubmit>`)

**✓ Acceptance:** Both buttons are right-aligned, same baseline, correct spacing, cancel and create both fire their handlers on click.

---

## Fix 3 — Create Session: Convert Inline Form to Dialog

**Problem:** The create-session form is rendered inline in the main page, pushing content down and breaking the layout flow. Per Spec §6.2.5, write actions must use a confirmation dialog; and per the design system §8.5, modals are the right pattern for forms that create new records.

**What to build:**

1. **Remove** the inline create-session form from the page entirely.

2. **Add** a "New Session" primary button to the top-right of the Sessions Panel (Zone A from Fix 1). Use `Plus` icon from `lucide-react`.

3. **Build a `<CreateSessionDialog>` component** with the following structure:

```
Overlay: fixed inset-0, bg rgba(0,0,0,0.65), backdrop-blur-sm, z-50
Dialog box: bg --bg-surface-raised, rounded-2xl (24px), max-w-md, w-full, p-8, shadow-modal
  Header row: "New Session" in text-h2 + X close button (top-right, icon-only)
  Form fields (stacked, gap-4):
    - Date (input type="date", max=today per Spec §6.1.2)
    - Topic (text input, placeholder "e.g. ReAct Agent Pattern")
    - Session Type (select: Core / Advanced / Workshop / Security)
    - Duration in minutes (number input, min=30, max=300, step=30)
    - Notes (textarea, 3 rows, optional)
  Button row (Fix 2 pattern)
```

4. **State:** `const [showCreate, setShowCreate] = useState(false)` in the parent page. Dialog renders conditionally: `{showCreate && <CreateSessionDialog onClose={() => setShowCreate(false)} onCreated={refetchSessions} />}`.

5. **On Create:** call `supabase.from('sessions').insert({...})`. On success: close dialog, call `onCreated()` to refetch the sessions list, show a brief success toast ("Session created").

6. **Close triggers:** clicking the X button, pressing Escape, clicking the backdrop overlay. Do NOT close the dialog on form submit — only close after the Supabase insert resolves successfully.

7. **Date constraint:** set `max={new Date().toISOString().split('T')[0]}` on the date input. Disable the Create button if `date > today`.

**✓ Acceptance:** "New Session" button opens the dialog. Dialog closes on X / Escape / backdrop. Form creates a session in Supabase. Sessions table in Zone A refreshes after creation. Inline form is gone from the page.

---

## Fix 4 — Student Roster: Fix Visibility, Layout, and Functional Issues

**Problem:** The student roster card either does not open, renders incorrectly, or has broken state. This is a blocking issue — it is the core of the attendance marking flow.

**Rebuild the `<StudentRoster>` component from scratch** with the following spec:

### Data
```js
// Fetch all students
const { data: students } = await supabase
  .from('students')
  .select('id, name, usn, branch')
  .order('name');

// Fetch existing attendance for selected session (for pre-populate)
const { data: existing } = await supabase
  .from('attendance')
  .select('student_id, status')
  .eq('session_id', selectedSession.id);
```
Build `attendance` state as `Map<studentId, 'present' | 'absent' | null>`. Pre-populate from `existing` rows.

### Layout
```
Card (--bg-surface, full width, rounded-xl)
  Sticky header (position: sticky, top: 0, bg: --bg-surface, z: 10, pb: 12px, border-b: --border-subtle)
    Row 1: "Student Roster" label (text-label) + "{N} students" (text-body-sm secondary)
    Row 2: Search input (full width) | "All Present" button | "All Absent" button | View toggle (Grid/List)
  Scrollable body (max-height: 60vh, overflow-y: auto)
    [student rows/cards here]
  Sticky footer (position: sticky, bottom: 0, bg: --bg-surface, pt: 12px, border-t: --border-subtle)
    Live tally: "22 present · 3 absent · 0 unmarked"
    Save button (primary, disabled if 0 students marked)
```

### List View Row (default, 56px height per Design System §11.3)
```
[Status toggle button] [Name (text-body-lg)] [USN (text-caption mono tertiary)] [Branch pill]
```
The status toggle button replaces the checkbox (see Fix 5 for the interaction).

### Grid View Card
A 3-column grid (2-col on tablet, 1-col on mobile). Each card:
- Initials avatar (2-letter, colored by status: green bg when present, red bg when absent, surface-raised bg when unmarked)
- Name (text-body-sm, bold)
- USN (mono, text-micro, tertiary)
- Branch pill
- Status toggle button at bottom (full width of card)

### Search
Filter `students` array client-side on `name` and `usn`. Case-insensitive. Filtering does not reset attendance state.

### ✓ Acceptance:
- Roster renders all students from Supabase on load
- Existing attendance rows pre-populate when a previously-marked session is opened
- Search filters the list live without clearing marks
- Grid and list view both render correctly at all breakpoints
- "All Present" and "All Absent" bulk-mark all filtered students

---

## Fix 5 — Attendance Marking UX: Replace Checkbox with Visual Status Toggle

**Problem:** Standard HTML checkboxes are too small and low-contrast for the mentor's use case (marking 65 students on a phone while walking around). The interaction needs to be faster, more visual, and more tap-friendly.

**Design pattern: 3-state tap-cycle button**

Each student has a status toggle button that cycles through three states on each tap:
```
unmarked → present → absent → present → absent → ...
```
(First tap = present. Second tap = absent. No way to go back to "unmarked" after first tap — force a decision.)

### In List View
Replace the checkbox column with a **large status button** on the LEFT side of each row:

```
Unmarked state:
  40×40px, rounded-lg (--radius-md)
  Border: 1px --border-default
  Background: transparent
  Icon: none, just a hollow square hint

Present state:
  40×40px, rounded-lg
  Border: 1px --success-border
  Background: --success-bg
  Icon: Check (16px, --success-fg, strokeWidth 2.5)
  Subtle pulse animation on state change (scale 0.92 → 1.05 → 1.0, 180ms)

Absent state:
  40×40px, rounded-lg
  Border: 1px --danger-border
  Background: --danger-bg
  Icon: X (16px, --danger-fg, strokeWidth 2.5)
  Same pulse animation
```

The entire **row** also gets a left-border accent:
- Present → 3px `--success-fg` left border on the row
- Absent → 3px `--danger-fg` left border

### In Grid View
The status toggle is a **full-width button at the bottom of each card**:
- Unmarked: `"Mark"` label, `--text-tertiary`, `--border-default` border
- Present: `"✓ Present"` label, `--success-fg`, `--success-bg` background
- Absent: `"✗ Absent"` label, `--danger-fg`, `--danger-bg` background

The card background itself tints:
- Present → card border becomes `--success-border`
- Absent → card border becomes `--danger-border`

### Keyboard / Accessibility
- Each toggle button is focusable with tab
- Space / Enter fires the toggle
- `aria-label={`Mark ${student.name} as ${nextStatus}`}`

**✓ Acceptance:** Tapping a student in list view cycles through all 3 states correctly. Visual change is immediate (no lag). Row tinting is visible. Works on a 375px mobile viewport with 44px+ tap targets.

---

## Fix 6 — Post-Save Redirect: Return to Sessions Panel with Updated State

**Problem:** After saving attendance there is no redirect or feedback — the user is left on the marking screen with no clear next step.

**What to build:**

### Save Flow (4 steps)

**Step 1 — Confirmation Dialog** (Spec §6.2.5)
Before saving, show a `<SaveConfirmDialog>` that displays:
- Session name + date
- Summary chips: `{presentCount} Present` · `{absentCount} Absent` · `{unmarkedCount} Unmarked` (warning chip if unmarked > 0)
- Warning if unmarked > 0: "X students not marked — they will be saved as unmarked."
- If this session already has attendance: warning banner: "This will overwrite existing attendance."
- Two buttons: "Cancel" (secondary) and "Save Attendance" (primary, `--accent-glow`)

**Step 2 — Upsert**
```js
const rows = students
  .filter(s => attendanceMap.get(s.id) !== null)
  .map(s => ({
    student_id: s.id,
    session_id: selectedSession.id,
    status: attendanceMap.get(s.id), // 'present' | 'absent'
  }));

const { error } = await supabase
  .from('attendance')
  .upsert(rows, { onConflict: 'student_id,session_id' });
```
Never use `insert()` — only `upsert()` (Skill §10 anti-pattern).

**Step 3 — Success state**
On successful save:
1. Close the Quick-Mark Panel (Zone B from Fix 1)
2. Refresh the sessions list in Zone A (refetch with the same query)
3. Show a toast notification at the top-right: "Attendance saved — {presentCount} present, {absentCount} absent" in `--success-fg` color, auto-dismiss after 3 seconds

**Step 4 — The session row in Zone A updates immediately**
The attendance count column in the sessions table (Zone A) updates to reflect the newly saved numbers without a full page reload.

**✓ Acceptance:** After save, user is back on the sessions list. The updated session row shows the correct attendance count. No redirect away from `/attendance` — they stay on the same page. Toast appears and auto-dismisses.

---

## Fix 7 — Large Class UX: Fast Marking Mode for 65+ Students

**Problem:** Scrolling through 65 students one by one to tap each status toggle is too slow for a real class. The mentor needs to be able to mark a full class in under 60 seconds.

**Build three speed mechanisms:**

### 7A — "Exception Mode" (most important)
Add a toggle at the top of the roster: `"Mark all as Present first, then tap exceptions"`.

When the mentor turns this on:
1. All 65 students are immediately set to `present`
2. The view auto-scrolls to the top
3. A banner appears: "All marked present. Tap students who were absent."
4. The mentor only needs to tap the handful of absent students
5. The tally in the sticky footer shows live: "62 present · 3 absent"

This matches the real-world workflow — most students are present, the mentor tracks absences.

Toggle it off → all marks are cleared (prompt: "Clear all marks?")

**UI:** A `Switch` toggle (`<label>` wrapping a styled `<input type="checkbox">`) in the roster header row, labeled "Exception mode". Design: pill-shaped switch, `--accent-glow` when on, `--bg-surface-inset` when off.

### 7B — Branch Filter Tabs
Above the student list, add quick-filter tabs:
```
All (65) | CS (28) | AI (22) | IS (15)
```
Tab style: pill, active = `--accent-glow` bg + white text, inactive = `--bg-surface-inset` + `--text-tertiary`. Clicking a tab filters the visible list — attendance state for hidden students is preserved.

This lets the mentor mark one branch at a time without losing marks on others.

### 7C — Sticky Search with Quick Jump
The search input (from Fix 4) already filters by name/USN. Enhance it:
- After filtering to 1 student, automatically set focus on that student's toggle button (so the mentor can type a name, press Space to mark present, clear search, type next name)
- Show "1 result" hint below the input when filtered to a single student

### 7D — Unmark-Safety: "Marked" count badge
Add a badge on the roster card header: `"47 / 65 marked"` using `--warning-fg` color when `< totalStudents`, switching to `--success-fg` when all are marked. This gives the mentor a visual indicator they haven't missed anyone.

**✓ Acceptance:**
- Exception mode sets all students to present in one tap
- Branch tabs filter without clearing marks
- Search quick-jump works (type name → Space → clear → type next)
- Progress badge shows correct fraction at all times

---

## Global Constraints (Apply to All Fixes)

1. **All colors via CSS tokens only** — no hardcoded hex. Use `var(--success-fg)` not `#10B981`. Tailwind custom tokens from Design System §10 are fine.
2. **Mobile first** — all components must work on 375px. Touch targets ≥ 44×44px (Spec §6.2.1).
3. **No `<form onSubmit>`** — use `onClick` on all submit buttons (Skill §10 anti-pattern).
4. **Upsert, not insert** on all attendance writes (Skill §10 anti-pattern).
5. **Loading skeletons** on all Supabase-fetched sections — not spinners. Skeleton shape should match the content.
6. **No raw Supabase/JS error strings shown to user** — catch errors, log to console, show friendly message in UI.
7. **Future dates disabled** everywhere a date is selectable (Spec §6.1.2).
8. **Confirmation dialog before every save** (Spec §6.2.5).
9. **Design System §13 checklist** must pass for every component touched in this task.

---

## File Touch List

Only modify these files. Do not refactor unrelated code.

```
src/screens/MarkAttendance.jsx         ← main page (Fixes 1, 3, 6)
src/components/attendance/
  CreateSessionDialog.jsx              ← new file (Fix 3)
  StudentRoster.jsx                    ← rebuilt (Fixes 4, 5, 7)
  SessionsPanel.jsx                    ← new file (Fix 1)
  SaveConfirmDialog.jsx                ← new file (Fix 6)
  QuickMarkPanel.jsx                   ← new file (Fix 1 Zone B)
src/hooks/
  useAttendance.js                     ← new file: encapsulates fetch + upsert logic
  useSessions.js                       ← new file: fetches sessions with attendance counts
```

If any of these files already exist and have working logic, preserve that logic and augment — do not delete working code.

---

## Done Condition

This task is complete when all of the following are true:

- [ ] `/attendance` landing page shows sessions in table/grid view — no blank space
- [ ] New Session dialog opens on "+" button, creates session, and closes cleanly
- [ ] Button alignment in create-session form is right-aligned with correct spacing
- [ ] Student roster renders all students, pre-populates existing attendance, search works
- [ ] Status toggle cycles correctly through unmarked → present → absent with visual feedback
- [ ] Exception mode marks all present in one tap and lets mentor tap-to-absent exceptions
- [ ] Branch filter tabs filter without losing marks
- [ ] Progress badge shows X/N marked
- [ ] Saving attendance shows confirm dialog, upserts to Supabase, returns to sessions list
- [ ] Sessions list row updates attendance count after save without full page reload
- [ ] Toast notification appears on successful save
- [ ] All of the above work on 375px mobile viewport
- [ ] Zero console errors on any of these flows
- [ ] Design System §13 checklist passes for all new/modified components
