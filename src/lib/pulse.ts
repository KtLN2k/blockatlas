const send = (body: object) => {
  if (import.meta.env.DEV) return;
  void fetch('/api/pulse', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), keepalive: true }).catch(() => {});
};
let page = 'home';
const told = new Set<string>();

/** Adds one to today's count for this kind of page. Nothing about the visitor is sent. */
export function countPage(next: string) { page = next; send({ page }); }

/** Reports a page error once per visit, by its first line only. */
export function reportError(err: unknown) {
  const message = (err instanceof Error ? `${err.name}: ${err.message}` : String(err)).split('\n')[0].slice(0, 200);
  if (told.has(message) || told.size > 10) return;
  told.add(message);
  send({ page, error: message });
}
export function watchErrors() {
  window.addEventListener('error', (e) => { if (e.error) reportError(e.error); });
  window.addEventListener('unhandledrejection', (e) => reportError(e.reason));
}
