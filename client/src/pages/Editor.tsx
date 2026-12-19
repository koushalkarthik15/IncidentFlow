import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { affectedService, severity, createIncident, editIncident, editableFields, type IncidentDto, type CreateIncident } from '@incidentflow/shared/incidents';
import { useUsers, useWrite } from '../api/incidents.js';
import { Crumbs, Failure, label, ranks } from '../components/ui.js';

export function Editor({ incident }: { incident?: IncidentDto }) {
  const [initial] = useState(incident);
  const users = useUsers();
  const save = useWrite(initial?.id);
  const { register, handleSubmit, watch, formState: { errors } } = useForm<CreateIncident>({
    resolver: zodResolver(createIncident),
    defaultValues: initial ? { title: initial.title, description: initial.description,
      severity: initial.severity, affectedService: initial.affectedService } : { severity: 'SEV3' },
  });
  const values = watch();
  const changed = (data: CreateIncident) => editableFields.filter(k => data[k]?.trim() !== initial?.[k]);
  const title = initial ? 'Edit incident' : 'New incident';
  const locked = incident?.status === 'RESOLVED';
  return <div className="editor"><Crumbs title={title} /><h1>{title}</h1>
    <form noValidate className="stack mt-7" onSubmit={handleSubmit(data => {
      if (locked || save.isPending) return;
      if (!initial) return save.mutate({ kind: 'create', body: data });
      const patch = Object.fromEntries(changed(data).map(k => [k,data[k]]));
      if (changed(data).length) save.mutate({ kind: 'edit', body: editIncident.parse({ ...patch, expectedRevision: initial.revision }) });
    })}>
      <label>Title *<input required placeholder="What went wrong?" maxLength={150} {...register('title')} />
        {errors.title && <span role="alert">Enter 5–150 characters.</span>}</label>
      <label>Description *<textarea required rows={7} maxLength={5000} placeholder="Describe the impact, symptoms and affected systems." {...register('description')} />
        {errors.description && <span role="alert">Enter 10–5000 characters.</span>}</label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label>Affected service *<select required {...register('affectedService')}>
          {affectedService.options.map(s => <option key={s} value={s}>{label(s)}</option>)}</select></label>
        <label>Severity *<select required {...register('severity')}>
          {severity.options.map(s => <option key={s} value={s}>{s} · {ranks[s]}</option>)}</select></label>
      </div>
      {!initial && <label>Assignee<select {...register('assigneeId', { setValueAs: value => value || null })}>
        <option value="">Unassigned</option>{users.data?.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select>
        {users.isPending && 'Loading users…'}{users.data?.length === 0 && 'No available engineers'}
      </label>}
      {!initial && <Failure error={users.error} retry={() => void users.refetch()} />}
      {locked && <p role="alert">Reopen this incident before editing.</p>}
      <Failure error={save.error} id={initial?.id} />
      <div className="flex flex-wrap justify-end gap-3"><Link className="btn" to={initial ? '/incidents/' + initial.id : '/incidents'}>Cancel</Link>
        <button className="primary" disabled={locked || save.isPending || (!!initial && !changed(values).length)}>
          {save.isPending ? 'Saving…' : initial ? 'Save changes' : 'Create incident'}</button></div>
    </form></div>;
}
