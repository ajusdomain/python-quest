// Client-side wrapper around the Pyodide Web Worker.
// Enforces a wall-clock timeout by recycling the worker.

import type { LearningErrorType } from '@/lib/learningTypes';

export interface RunResult {
  ok: boolean;
  stdout: string;
  stderr: string;
  error?: string;
  errorType?: LearningErrorType;
}

const RUN_TIMEOUT_MS = 8000;
const ENGINE_TIMEOUT_MS = 30000;

let worker: Worker | null = null;
let readyPromise: Promise<void> | null = null;
let pendingId = 0;
const pending = new Map<number, { resolve: (r: RunResult) => void; timer: ReturnType<typeof setTimeout> }>();

function spawnWorker(): Promise<void> {
  return new Promise((resolve, reject) => {
    const w = new Worker('/pyodide/python-worker.js', { type: 'module' });
    const timeout = setTimeout(() => reject(new Error('Python engine load timeout')), ENGINE_TIMEOUT_MS);
    w.onmessage = (e) => {
      const d = e.data;
      if (d.type === 'ready') {
        clearTimeout(timeout);
        resolve();
        return;
      }
      if (d.type === 'error') {
        clearTimeout(timeout);
        reject(new Error(d.error));
        return;
      }
      const p = pending.get(d.id);
      if (p) {
        clearTimeout(p.timer);
        pending.delete(d.id);
        p.resolve({
          ok: !!d.ok,
          stdout: d.stdout ?? '',
          stderr: d.stderr ?? '',
          error: d.error,
          errorType: d.errorType,
        });
      }
    };
    w.onerror = (e) => {
      clearTimeout(timeout);
      reject(new Error(e.message || 'Worker failed'));
    };
    worker = w;
  });
}

export function ensurePythonEngine(): Promise<void> {
  if (!readyPromise) {
    readyPromise = spawnWorker().catch((e) => {
      readyPromise = null;
      worker = null;
      throw e;
    });
  }
  return readyPromise;
}

export async function runPython(code: string): Promise<RunResult> {
  await ensurePythonEngine();
  const id = ++pendingId;
  return new Promise<RunResult>((resolve) => {
    const timer = setTimeout(() => {
      // Python is stuck (e.g. infinite loop). Recycle the worker.
      pending.delete(id);
      recycleWorker();
      readyPromise = null;
      resolve({
        ok: false,
        stdout: '',
        stderr: '',
        error: 'Time limit exceeded (8s). Check for infinite loops.',
        errorType: 'TIMEOUT',
      });
    }, RUN_TIMEOUT_MS);
    pending.set(id, { resolve, timer });
    worker!.postMessage({ id, code });
  });
}

function recycleWorker() {
  if (worker) {
    worker.terminate();
    worker = null;
  }
  // Resolve any stragglers
  pending.forEach((p) => {
    clearTimeout(p.timer);
    p.resolve({ ok: false, stdout: '', stderr: '', error: 'Engine restarted', errorType: 'UNKNOWN' });
  });
  pending.clear();
}
