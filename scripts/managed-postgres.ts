import { spawn, type ChildProcess } from 'node:child_process';
import { once } from 'node:events';
import { Client } from 'pg';
import { postgresBinaries } from './initialize-postgres';
export class ManagedPostgres {
  private child?: ChildProcess;
  constructor(
    private options: { databaseDir: string; user: string; password: string; port: number },
  ) {}
  async start() {
    const { postgres } = await postgresBinaries();
    const child = spawn(
      postgres,
      ['-D', this.options.databaseDir, '-p', String(this.options.port), '-h', '127.0.0.1'],
      { windowsHide: true, env: { ...process.env, LC_MESSAGES: 'C' } },
    );
    this.child = child;
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error('PostgreSQL startup timeout'));
      }, 30000);
      child.stderr?.on('data', (chunk) => {
        const text = String(chunk);
        if (text.includes('ready to accept connections')) {
          clearTimeout(timer);
          resolve();
        }
      });
      child.once('error', (error) => {
        clearTimeout(timer);
        reject(error);
      });
      child.once('exit', (code) => {
        clearTimeout(timer);
        reject(new Error(`PostgreSQL stopped (${code})`));
      });
    });
  }
  async stop() {
    const child = this.child;
    if (!child || child.exitCode !== null) return;
    const { pg_ctl } = await postgresBinaries();
    const ended = once(child, 'exit');
    const ctl = spawn(pg_ctl, ['-D', this.options.databaseDir, '-m', 'fast', '-w', 'stop'], {
      windowsHide: true,
      stdio: 'ignore',
      env: process.env,
    });
    const [code] = await once(ctl, 'exit');
    if (code !== 0) throw new Error(`PostgreSQL shutdown failed (${code})`);
    await ended;
    this.child = undefined;
  }
  getPgClient(database = 'postgres') {
    return new Client({
      host: '127.0.0.1',
      port: this.options.port,
      user: this.options.user,
      password: this.options.password,
      database,
    });
  }
  async createDatabase(name: string) {
    if (!/^[a-z_]+$/.test(name)) throw new Error('Invalid database name');
    const client = this.getPgClient();
    await client.connect();
    try {
      await client.query(`CREATE DATABASE "${name}"`);
    } finally {
      await client.end();
    }
  }
}
