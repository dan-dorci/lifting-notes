// Daily log for one exercise: today's note editor on top, past days below
// (newest first). Past entries are editable by tapping them. Notes save on
// blur / Save; clearing the text deletes that day's note.
import { html, useState, useRef, TopBar } from '../ui.js';
import * as state from '../state.js';

function fmtDay(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined,
    { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}

function NoteEditor({ exId, date, initial, onDone, autoFocus }) {
  const [text, setText] = useState(initial);
  const [saved, setSaved] = useState(false);
  const latest = useRef(initial); // always the newest keystrokes, even mid-render
  const save = () => {
    state.setDailyNote(exId, latest.current, date);
    setSaved(true);
    if (onDone) onDone();
  };
  return html`
    <textarea class="daily-text" placeholder="How did it go today?" value=${text} autoFocus=${autoFocus}
      onInput=${(e) => { latest.current = e.target.value; setText(e.target.value); setSaved(false); }}
      onBlur=${save} />
    <div class="row" style="margin:6px 0 4px">
      <span class="grow hint" style="margin:0">${saved && text.trim() ? 'Saved ✓' : ''}</span>
      <button class="btn-quiet" onPointerDown=${(e) => e.preventDefault()} onClick=${save}>Save</button>
    </div>`;
}

// exId = null → overall day notes (not tied to any exercise).
export function DailyLog({ exId = null }) {
  const [editing, setEditing] = useState(null); // date key of past entry being edited
  const ex = exId ? state.getExercise(exId) : { id: null };
  if (!ex) return html`<div class="empty">Exercise not found.</div>`;
  const today = state.localDateKey();
  const todayNote = state.dailyNote(ex.id, today);
  const past = state.dailyNotesFor(ex.id).filter((n) => n.date !== today);

  return html`
    <${TopBar} title=${exId ? 'Daily log' : 'Day notes'} back=${exId ? `/ex/${ex.id}` : '/'} />
    <div class="screen">
      <div class="hint" style="margin-top:0">
        ${exId ? state.exName(ex) : 'Overall notes for the day — sleep, energy, how the session went.'}
      </div>

      <div class="section">Today — ${fmtDay(today)}</div>
      <${NoteEditor} key=${today} exId=${ex.id} date=${today} initial=${todayNote ? todayNote.text : ''} />

      <div class="section">Previous days</div>
      ${past.length === 0 && html`<div class="hint">No earlier notes yet.</div>`}
      ${past.map((n) => editing === n.date
        ? html`
          <div class="daily-entry" key=${n.id}>
            <div class="daily-date">${fmtDay(n.date)}</div>
            <${NoteEditor} exId=${ex.id} date=${n.date} initial=${n.text} autoFocus=${true}
              onDone=${() => setEditing(null)} />
          </div>`
        : html`
          <div class="daily-entry" key=${n.id} onClick=${() => setEditing(n.date)}>
            <div class="daily-date">${fmtDay(n.date)}</div>
            <div class="daily-body">${n.text}</div>
          </div>`)}
      ${past.length > 0 && html`<div class="hint">Tap a note to edit it. Clear the text to delete it.</div>`}
    </div>`;
}
