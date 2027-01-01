// Only classify native shareFileMessage failures; chooser cancellation has its
// own API context. A cancel word inside a diagnostic must remain a real error.
export function isShareFileCancel(error: unknown): boolean {
  let message: string;
  try {
    const errMsg = error && typeof error === 'object' ? (error as {errMsg?: unknown}).errMsg : '';
    message = String(errMsg || '').trim().toLowerCase();
  } catch { return false; }
  return /^sharefilemessage\s*:\s*fail\s+(?:cancel|canceled|cancelled)$/.test(message);
}
