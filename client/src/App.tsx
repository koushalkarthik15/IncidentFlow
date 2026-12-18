import { useQuery } from '@tanstack/react-query';
import { healthSchema } from '@incidentflow/shared';

export function App() {
  const query = useQuery({
    queryKey: ['health'],
    queryFn: async ({ signal }) => {
      const response = await fetch('/api/v1/health', { signal });
      const health = healthSchema.parse(await response.json());
      if (response.status !== (health.status === 'ok' ? 200 : 503)) {
        throw new Error('Unexpected status');
      }
      return health;
    },
    retry: 1,
    refetchInterval: 30000,
  });
  const health = query.isError ? undefined : query.data;
  const ready = health?.status === 'ok';
  return (
    <main className="mx-auto max-w-xl px-6 pt-[15vh]">
      <header className="font-semibold tracking-tight text-teal-800">IncidentFlow</header>
      <h1 className="my-6 text-4xl font-semibold tracking-tight">System health</h1>
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm" aria-live="polite">
        <div className="flex items-center gap-3 text-xl font-medium">
          <span className={ready ? 'bg-emerald-500' : 'bg-amber-500'} />
          {query.isPending ? 'Checking services…' : ready ? 'All systems operational'
            : query.isError ? 'Health check failed' : 'Service unavailable'}
        </div>
        <p className="mt-3 text-slate-600">Database {health?.database ?? 'status unknown'}</p>
        <button className="mt-6 rounded-lg bg-teal-800 px-4 py-2 text-white disabled:opacity-60"
          disabled={query.isFetching} onClick={() => void query.refetch()}>
          {query.isFetching ? 'Checking…' : 'Check again'}
        </button>
      </section>
    </main>
  );
}
