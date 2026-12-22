import { spawnSync } from 'node:child_process';
import { writeFileSync, unlinkSync, cpSync, existsSync } from 'node:fs';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { randomUUID } from 'node:crypto';
// Preserve the OS environment (especially SystemRoot on Windows).
export async function postgresBinaries() {
  const platform = process.platform === 'win32' ? 'windows' : process.platform;
  const packageName = `@embedded-postgres/${platform}-${process.arch}`;
  const binaries = await import(packageName);
  if (process.platform === 'win32' && /[^\x00-\x7F]/.test(binaries.initdb)) {
    const native = path.resolve(path.dirname(binaries.initdb), '..');
    const destination = path.join(tmpdir(), 'nutriplan-pg17-native');
    if (!existsSync(path.join(destination, 'bin', 'initdb.exe')))
      cpSync(native, destination, { recursive: true });
    return {
      initdb: path.join(destination, 'bin', 'initdb.exe'),
      postgres: path.join(destination, 'bin', 'postgres.exe'),
      pg_ctl: path.join(destination, 'bin', 'pg_ctl.exe'),
    };
  }
  return binaries as { initdb: string; postgres: string; pg_ctl: string };
}
export async function initializePostgres(directory: string, user: string, password: string) {
  const { initdb } = await postgresBinaries();
  const passwordFile = path.join(tmpdir(), `nutriplan-pg-${randomUUID()}.txt`);
  writeFileSync(passwordFile, password, { mode: 0o600 });
  try {
    const result = spawnSync(
      initdb,
      [
        '-D',
        directory,
        '-U',
        user,
        '--auth=scram-sha-256',
        `--pwfile=${passwordFile}`,
        '--encoding=UTF8',
        '--locale=C',
      ],
      { stdio: 'inherit', windowsHide: true, env: process.env },
    );
    if (result.status !== 0) throw new Error(`PostgreSQL initdb failed (${result.status}).`);
  } finally {
    unlinkSync(passwordFile);
  }
}
