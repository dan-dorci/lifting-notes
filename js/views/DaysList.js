import { html, useState, useRef, TopBar, navigate } from '../ui.js';
import * as state from '../state.js';
import { useLongPressReorder } from '../dnd.js';

function DayCard({ day, editing, lifted, rowRef, onPointerDown, onClickGuard }) {
  const exs = day.exerciseIds.map(state.getExercise).filter((e) => e && !e.archived);
  const done = exs.filter((e) => state.groupCompletedToday(e)).length;
  const [name, setName] = useState(day.name);

  const del = (e) => {
    e.preventDefault();
    const msg = exs.length
      ? `Delete the "${day.name}" split? Its ${exs.length} exercises stay in All exercises with their history.`
      : `Delete the "${day.name}" split?`;
    if (confirm(msg)) state.deleteDay(day.id);
  };

  return html`
    <a class=${`card day-card draggable${lifted ? ' lifting' : ''}`}
      href=${`#/day/${day.id}`} ref=${rowRef}
      onPointerDown=${editing ? null : onPointerDown}
      onClick=${(e) => { onClickGuard(e); if (editing) e.preventDefault(); }}>
      <div class="row">
        ${editing
          ? html`<input class="grow" value=${name} aria-label="split name"
              onClick=${(e) => e.preventDefault()}
              onInput=${(e) => setName(e.target.value)}
              onBlur=${() => { state.renameDay(day.id, name); setName(state.getDay(day.id)?.name ?? name); }} />`
          : html`<div class="grow">${day.name}</div>`}
        ${!editing && done > 0 && html`<span class="badge done">${done}/${exs.length} today</span>`}
        ${editing && html`<button class="icon-btn danger" aria-label="delete split" onClick=${del}>✕</button>`}
      </div>
      <div class="meta">${exs.length} exercises</div>
    </a>`;
}

export function DaysList() {
  const [editing, setEditing] = useState(false);
  const [newName, setNewName] = useState('');
  const screenRef = useRef(null);
  const doc = state.getDoc();
  const nDay = state.dailyNotesFor(null).length;
  const sorted = [...doc.days].sort((a, b) => a.order - b.order);

  const dnd = useLongPressReorder({
    getIds: () => [...state.getDoc().days].sort((a, b) => a.order - b.order).map((d) => d.id),
    onCommit: (ids) => state.reorderDays(ids),
    scrollEl: () => screenRef.current,
  });
  const days = dnd.order ? dnd.order.map(state.getDay).filter(Boolean) : sorted;

  const add = () => {
    const n = newName.trim();
    if (!n) return;
    state.createDay(n);
    setNewName('');
  };

  return html`
    <${TopBar} title="Lifting Notes"
      right=${html`<button onClick=${() => setEditing(!editing)}>${editing ? 'Done' : 'Edit'}</button>`} />
    <div class="screen" ref=${screenRef}>
      ${days.length === 0 && html`<div class="empty">No splits yet — tap Edit to add one.</div>`}
      ${days.map((day) => html`
        <${DayCard} key=${day.id} day=${day} editing=${editing}
          lifted=${dnd.dragId === day.id}
          rowRef=${dnd.rowRef(day.id)}
          onPointerDown=${dnd.onPointerDown(day.id)}
          onClickGuard=${dnd.onClickGuard} />`)}

      ${editing && html`
        <div class="row" style="margin:4px 0 6px">
          <input class="grow" placeholder="New split name (e.g. Full Body)" value=${newName}
            onInput=${(e) => setNewName(e.target.value)}
            onKeyDown=${(e) => { if (e.key === 'Enter') add(); }} />
          <button class="btn-quiet" onClick=${add}>Add</button>
        </div>
        <div class="hint">Tap a name to rename it. Deleting a split keeps its exercises in All exercises.</div>`}
      ${!editing && days.length > 1 && html`<div class="hint">Hold a split, then drag to reorder.</div>`}

      <button class="btn-quiet log-btn" onClick=${() => navigate('/journal')}>
        📝 Day notes${nDay > 0 ? ` (${nDay})` : ''}
        ${state.dailyNote(null) && html`<span class="badge done" style="margin-left:6px">today</span>`}
      </button>
      <div class="footer-links">
        <a href="#/library">All exercises</a>
        <a href="#/settings">Settings</a>
      </div>
    </div>`;
}
