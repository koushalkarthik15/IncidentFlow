import { Dashboard } from './pages/Dashboard.js';
import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { List } from './pages/List.js';
import { Editor } from './pages/Editor.js';
import { Details } from './pages/Details.js';
import { Toast } from './components/ui.js';
import { ChevronDown, Eye, EyeOff, LogOut } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema, type AuthenticatedUser, type Login } from '@incidentflow/shared/auth';
import { login, logout, restore } from './api/auth.js';
import { ApiError, explain, resetSession } from './api/client.js';

function Brand() {
  return <span className="brand"><img src="/incidentflow.svg" width="28" height="28" alt="" />IncidentFlow</span>;
}

export function Avatar({ name }: { name: string }) {
  return <span className="avatar" aria-hidden>{name.split(/\s+/).slice(0,2).map(n => n[0]).join('').toUpperCase()}</span>;
}

function SignIn({ expired }: { expired: boolean }) {
  const [visible, show] = useState(false);
  const query = useQueryClient();
  const { register, handleSubmit, formState: { errors } } = useForm<Login>({ resolver: zodResolver(loginSchema) });
  const signin = useMutation({
    mutationFn: login, retry: false, gcTime: 0,
    onSuccess: user => query.setQueryData(['me'], user),
  });
  return <main className="center"><form className="signin stack" noValidate
    onSubmit={handleSubmit(values => { if (!signin.isPending) signin.mutate(values); })}>
    <Brand />
    <div><h1>Sign in to IncidentFlow</h1><p>{expired ? 'Your session expired. Sign in again.' : "Access your team’s incident workspace."}</p></div>
    <label>Email<input type="email" autoComplete="username" placeholder="you@company.com" required
      {...register('email')} aria-invalid={!!errors.email} />
      {errors.email && <span role="alert">Enter a valid email address.</span>}</label>
    <div><label htmlFor="password">Password</label><div className="password">
      <input id="password" type={visible ? 'text' : 'password'} autoComplete="current-password"
        required {...register('password')} aria-invalid={!!errors.password} />
      <button type="button" aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => show(!visible)}>
        {visible ? <EyeOff /> : <Eye />}</button></div>
      {errors.password && <span role="alert">Enter your password (up to 128 characters).</span>}</div>
    {signin.error && <p role="alert">{signin.error instanceof ApiError && signin.error.status === 401
      ? 'Incorrect email or password.' : explain(signin.error)}</p>}
    <button className="primary" disabled={signin.isPending}>{signin.isPending ? 'Signing in…' : 'Sign in'}</button>
  </form></main>;
}

function Header({ user, end }: { user: AuthenticatedUser; end: () => void }) {
  const signout = useMutation({ mutationFn: logout, retry: false, onSuccess: end });
  return <header><div className="wrap bar">
    <Link to="/dashboard"><Brand /></Link>
    <nav className="flex gap-5"><NavLink to="/dashboard">Overview</NavLink><NavLink to="/incidents">Incidents</NavLink></nav>
    <details onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false; }}
      onKeyDown={e => { if (e.key === 'Escape') {
        e.currentTarget.open = false;
        e.currentTarget.querySelector('summary')?.focus();
      } }}>
      <summary aria-label="Account"><Avatar name={user.name} /><span>{user.name}</span><ChevronDown /></summary>
      <div className="menu"><strong>{user.name}</strong><p>{user.role === 'ADMIN' ? 'Administrator' : 'Member'}</p>
        <button disabled={signout.isPending} onClick={() => signout.mutate()}><LogOut />Sign out</button>
        {signout.error && <p role="alert">{explain(signout.error)}</p>}</div>
    </details>
  </div></header>;
}

export function App() {
  const cache = useQueryClient();
  const location = useLocation();
  const navigate = useNavigate();
  const [expired, setExpired] = useState(false);
  const me = useQuery({ queryKey: ['me'], queryFn: ({ signal }) => restore(signal), retry: false,
    staleTime: Infinity, refetchOnWindowFocus: 'always' });
  function end(expiry: boolean) {
    resetSession();
    cache.clear();
    cache.setQueryData(['me'], null);
    setExpired(expiry);
    if (!expiry) navigate('/login', { replace: true });
  }
  useEffect(() => {
    const expire = () => end(true);
    window.addEventListener('session-ended', expire);
    return () => window.removeEventListener('session-ended', expire);
  });
  useEffect(() => {
    if (me.data === null) {
      resetSession();
      cache.removeQueries({ predicate: query => query.queryKey[0] !== 'me' });
    }
  }, [me.data, cache]);
  if (me.isPending) return <main className="center" role="status">Restoring session…</main>;
  if (me.isError) return <main className="center"><div role="alert">Unable to restore session. <button onClick={() => void me.refetch()}>Retry</button></div></main>;
  if (!me.data) return location.pathname === '/login' ? <SignIn expired={expired} />
    : <Navigate replace to="/login" state={{ from: location.pathname + location.search }} />;
  if (location.pathname === '/login' || location.pathname === '/') {
    const from: unknown = location.state?.from;
    const safe = typeof from === 'string' &&
      /^\/(?:dashboard|incidents(?:\/(?:new|[a-f\d]{24}(?:\/edit)?))?)\/?(?:\?[^#]*)?$/i.test(from);
    return <Navigate replace to={safe ? from : '/dashboard'} />;
  }
  return <><Header user={me.data} end={() => end(false)} /><main className="wrap" key={me.data.id}>
    <Routes>
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/incidents" element={<List />} />
      <Route path="/incidents/new" element={<Editor />} />
      <Route path="/incidents/:id" element={<Details user={me.data} />} />
      <Route path="/incidents/:id/edit" element={<Details user={me.data} edit />} />
      <Route path="*" element={<><h1>Page not found</h1><Link to="/incidents">Back to incidents</Link></>} />
    </Routes><Toast />
  </main></>;
}
