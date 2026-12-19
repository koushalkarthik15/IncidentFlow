export function listLocation(state: unknown) {
  const search = state && typeof state === 'object' && 'listSearch' in state ? state.listSearch : '';
  return '/incidents' + (typeof search === 'string' && search.startsWith('?') ? search : '');
}
