import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, Pencil } from 'lucide-react';
import type { IncidentDto } from '@incidentflow/shared/incidents';
import type { AuthenticatedUser } from '@incidentflow/shared/auth';
import { useUsers, useWrite } from '../api/incidents.js';
import { Failure } from './ui.js';

type Mode = 'Resolve' | 'Reopen' | 'Delete';

export function Actions({ item, user }: { item: IncidentDto; user: AuthenticatedUser }) {
  const users = useUsers();
  const [dialog, set] = useState<{ mode: Mode; snapshot: IncidentDto }>();
  const save = useWrite(item.id);
  const open = (mode: Mode) => set({ mode, snapshot: item });
  const assign = (assigneeId: string | null) => save.mutate({ kind: 'assignee', body: { assigneeId, expectedRevision: item.revision } });
  return <>
    <fieldset disabled={save.isPending || !!dialog} className="stack">
      {item.status === 'RESOLVED' ? <button className="primary" onClick={() => open('Reopen')}>Reopen incident</button> :
        <>
          <label>Change assignee<select value={item.assignee?.id ?? ''} disabled={!users.data}
            onChange={e => assign(e.target.value || null)}>
            <option value="">Unassigned</option>
            {item.assignee && !users.data?.some(u => u.id === item.assignee?.id) &&
              <option disabled value={item.assignee.id}>{item.assignee.name}</option>}
            {users.data?.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select></label>
          {users.isPending && <p>Loading engineers…</p>}
          {users.data?.length === 0 && <p>No available engineers</p>}
          <Failure error={users.error} retry={() => void users.refetch()} />
          {item.assignee?.id !== user.id && <button onClick={() => assign(user.id)}>Assign to me</button>}
          <Link className="btn" to={'/incidents/' + item.id + '/edit'}><Pencil />Edit incident</Link>
          {item.status === 'OPEN' && <button className="primary" onClick={() => save.mutate({ kind: 'status',
            body: { expectedRevision: item.revision, status: 'INVESTIGATING' } })}>Start investigation</button>}
          <button className={item.status === 'INVESTIGATING' ? 'primary' : undefined} onClick={() => open('Resolve')}>Resolve incident</button>
        </>}
      {user.role === 'ADMIN' && <button className="danger mt-3" onClick={() => open('Delete')}><Trash2 />Delete incident</button>}
      {save.isPending && <p role="status">Updating…</p>}
      <Failure error={save.error} id={item.id} />
    </fieldset>
    {dialog && <Confirmation {...dialog} close={() => set(undefined)} />}
  </>;
}

export function validNote(note: string, max: number) {
  return note.trim().length >= 5 && note.trim().length <= max;
}

function Confirmation({ mode, snapshot, close }: { mode: Mode; snapshot: IncidentDto; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [note, change] = useState('');
  const save = useWrite(snapshot.id, close);
  const max = mode === 'Resolve' ? 2000 : 1000;
  const expectedRevision = snapshot.revision;
  useEffect(() => {
    const element = ref.current!;
    element.showModal();
    return () => element.close();
  }, []);
  return <dialog ref={ref} aria-labelledby="confirm" onCancel={e => { e.preventDefault(); if (!save.isPending) close(); }}>
    <form className="stack" onSubmit={e => {
      e.preventDefault();
      if (save.isPending) return;
      if (mode === 'Delete') save.mutate({ kind: 'delete', expectedRevision });
      else if (validNote(note,max)) save.mutate({ kind: 'status', body: { expectedRevision,
        status: mode === 'Resolve' ? 'RESOLVED' : 'INVESTIGATING', note: note.trim() } });
    }}>
      <h2 id="confirm">{mode} incident</h2>
      <strong>{snapshot.title}</strong>
      {mode === 'Delete' ? <p>This incident and its history will disappear from normal workspace views.</p> :
        <label>{mode === 'Resolve' ? 'Resolution note' : 'Reopening reason'} *
          <textarea required rows={5} value={note} onChange={e => change(e.target.value)}
            placeholder={mode === 'Resolve' ? 'What fixed the issue?' : 'Why does this need further investigation?'} />
          <span className="text-sub text-xs">Enter 5–{max} characters. This note will appear in history.</span>
        </label>}
      <Failure error={save.error} id={snapshot.id} />
      <div className="flex flex-wrap gap-2 justify-end">
        <button type="button" onClick={close} disabled={save.isPending}>Cancel</button>
        <button className={mode === 'Delete' ? 'danger' : 'primary'}
          disabled={save.isPending || (mode !== 'Delete' && !validNote(note,max))}>
          {save.isPending ? 'Saving…' : 'Confirm ' + mode.toLowerCase()}</button>
      </div>
    </form></dialog>;
}
