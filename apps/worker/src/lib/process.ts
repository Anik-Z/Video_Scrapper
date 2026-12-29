import { spawn } from 'node:child_process';

export interface ProcessOptions {
  timeoutMs: number;
  cwd: string;
  maxOutputBytes: number;
}

export interface ProcessResult {
  exitCode: number | null;
  stdout: string;
  stderr: string;
  timedOut: boolean;
}

const STDERR_CAP_BYTES = 64 * 1024;

/**
 * The only env the child process receives. Database, Redis, and storage credentials
 * are never passed to extractor processes (docs/05, SEC-020).
 */
export function childEnv(cwd: string): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { HOME: cwd, TMPDIR: cwd, PYTHONUNBUFFERED: '1' };
  const allowed = ['PATH', 'LANG', 'LC_ALL'] as const;
  for (const key of allowed) {
    if (process.env[key]) env[key] = process.env[key];
  }
  if (process.platform === 'win32' && process.env.APPDATA) env.APPDATA = process.env.APPDATA;
  return env;
}

/**
 * Runs a binary with an argument array. shell is always false (SEC-030).
 * Output is capped and the process is killed on timeout (SEC-032).
 */
export function runProcess(bin: string, args: readonly string[], opts: ProcessOptions): Promise<ProcessResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(bin, [...args], {
      cwd: opts.cwd,
      env: childEnv(opts.cwd),
      shell: false,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    const stdout: Buffer[] = [];
    const stderr: Buffer[] = [];
    let stdoutBytes = 0;
    let stderrBytes = 0;
    let timedOut = false;

    child.stdout.on('data', (chunk: Buffer) => {
      if (stdoutBytes >= opts.maxOutputBytes) return;
      stdoutBytes += chunk.length;
      stdout.push(chunk);
    });
    child.stderr.on('data', (chunk: Buffer) => {
      if (stderrBytes >= STDERR_CAP_BYTES) return;
      stderrBytes += chunk.length;
      stderr.push(chunk);
    });

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, opts.timeoutMs);

    child.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
    child.on('close', (exitCode) => {
      clearTimeout(timer);
      resolve({
        exitCode,
        stdout: Buffer.concat(stdout).toString('utf8'),
        stderr: Buffer.concat(stderr).toString('utf8'),
        timedOut,
      });
    });
  });
}
