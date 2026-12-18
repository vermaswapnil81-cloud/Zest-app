// Continue only an explicitly active voice session across an in-app route change.
// Never persist permission in storage, resume on reload, or use a link to enable audio.
type Screen = 'preferences' | 'kitchen';
let pending: { screen: Screen; expires: number } | undefined;
function cancel() {
  pending = undefined;
  document.removeEventListener('visibilitychange', cancel);
}
export function continueVoice(screen: Screen) {
  if (document.hidden) return;
  pending = { screen, expires: performance.now() + 15000 };
  document.addEventListener('visibilitychange', cancel);
}
export function takeVoice(screen: Screen) {
  const resume = pending?.screen === screen && performance.now() < pending.expires && !document.hidden;
  cancel();
  return resume;
}
