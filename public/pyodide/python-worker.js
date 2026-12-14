// Python Quest — Pyodide Web Worker (module).
// Runs student Python entirely in the browser. No code reaches the server.
import { loadPyodide } from '/pyodide/pyodide.mjs';

let pyodide = null;
let stdoutBuf = '';
let stderrBuf = '';
let currentId = null;
let timedOut = false;

async function init() {
  pyodide = await loadPyodide({ indexURL: '/pyodide/' });
  pyodide.setStdout({ batched: (s) => { stdoutBuf += s + '\n'; } });
  pyodide.setStderr({ batched: (s) => { stderrBuf += s + '\n'; } });
  postMessage({ type: 'ready' });
}

function classifyError(errText) {
  // errText is Python traceback text captured from stderr / exception
  if (/SyntaxError/.test(errText)) return 'SYNTAX_ERROR';
  if (/NameError/.test(errText)) return 'NAME_ERROR';
  if (/TypeError/.test(errText)) return 'TYPE_ERROR';
  if (/ValueError/.test(errText)) return 'VALUE_ERROR';
  if (/IndexError/.test(errText)) return 'INDEX_ERROR';
  if (/KeyError/.test(errText)) return 'KEY_ERROR';
  if (/AttributeError/.test(errText)) return 'ATTRIBUTE_ERROR';
  if (/TimeoutError|timeout/i.test(errText)) return 'TIMEOUT';
  if (/Error|Exception|Traceback/.test(errText)) return 'RUNTIME_ERROR';
  return 'UNKNOWN';
}

self.onmessage = async (e) => {
  const { id, code } = e.data || {};
  if (!pyodide) {
    postMessage({ id, ok: false, error: 'Python engine still loading' });
    return;
  }
  currentId = id;
  stdoutBuf = '';
  stderrBuf = '';
  timedOut = false;
  try {
    await pyodide.runPythonAsync(code);
    postMessage({
      id,
      ok: true,
      stdout: stdoutBuf.replace(/\n$/, ''),
      stderr: stderrBuf.replace(/\n$/, ''),
    });
  } catch (err) {
    const msg = String(err && err.message ? err.message : err);
    const full = stderrBuf + '\n' + msg;
    postMessage({
      id,
      ok: false,
      stdout: stdoutBuf.replace(/\n$/, ''),
      error: msg,
      errorType: timedOut ? 'TIMEOUT' : classifyError(full),
      stderr: stderrBuf.replace(/\n$/, ''),
    });
  }
};

// Allow the main thread to interrupt long-running code by terminating
// this worker and spawning a fresh one.
self.onmessageerror = () => {};

init().catch((e) => postMessage({ type: 'error', error: String(e) }));
