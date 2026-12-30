/**
 * Backups of the SQLite database and the uploaded media (see "Backups" in the root README).
 *
 *   node scripts/backup.js serve           Daily backups; runs forever (service `backup`)
 *   node scripts/backup.js now             Full backup right now
 *   node scripts/backup.js boot            Database only, before Strapi starts (service `backend`)
 *   node scripts/backup.js list            Available backups
 *   node scripts/backup.js check           Exit 1 if the last daily backup is missing or old (healthcheck)
 *   node scripts/backup.js restore <name>  Restore a backup, with the backend stopped
 *
 * BACKUP_DIR/daily/<date>/   data.db + uploads/
 * BACKUP_DIR/boot/<date>/    data.db
 *
 * A file that did not change since the previous daily backup is a hard link to it, so
 * keeping many days of media takes little more space than one copy. Backups are written
 * to a `.partial` folder and renamed when complete: a folder without it is a whole backup.
 */

const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const ROOT = path.join(__dirname, '..');
const DB_FILE = path.resolve(ROOT, process.env.DATABASE_FILENAME || '.tmp/data.db');
const UPLOADS_DIR = path.resolve(ROOT, process.env.UPLOADS_DIR || 'public/uploads');
const BACKUP_DIR = path.resolve(process.env.BACKUP_DIR || '/backups');
const BACKEND_URL = process.env.BACKUP_BACKEND_URL || 'http://backend:1337';

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
/** Space always left free on the disk, which is shared with other stacks. */
const MIN_FREE_BYTES = 1024 ** 3;
/** A backend that keeps restarting must not push the good boot backups out. */
const BOOT_MIN_INTERVAL = 10 * MINUTE;

function intEnv(name, fallback, min, max) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new Error(`${name} must be a whole number from ${min} to ${max} (got "${raw}")`);
  }
  return value;
}

const KEEP = {
  daily: intEnv('BACKUP_KEEP_DAILY', 14, 1, 365),
  boot: intEnv('BACKUP_KEEP_BOOT', 10, 1, 365),
};
const HOUR_UTC = intEnv('BACKUP_HOUR_UTC', 6, 0, 23);

const log = (message) => console.log(`[backup] ${message}`);
const megabytes = (bytes) => `${(bytes / 1024 ** 2).toFixed(1)} MB`;

/** 2026-12-30T06-00-00Z: valid as a folder name, and sorts by date. */
const nameOf = (date) => `${date.toISOString().slice(0, 19).replace(/:/g, '-')}Z`;
const NAME = /^(\d{4}-\d{2}-\d{2})T(\d{2})-(\d{2})-(\d{2})Z$/;
const timeOf = (name) => Date.parse(name.replace(NAME, '$1T$2:$3:$4Z'));

/** Complete backups of a kind, oldest first. */
function backupsOf(kind) {
  const dir = path.join(BACKUP_DIR, kind);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((name) => NAME.test(name)).sort();
}

const lastOf = (kind) => backupsOf(kind).pop();

/** Relative paths of every regular file under `dir`. */
function filesIn(dir, prefix = '') {
  if (!fs.existsSync(path.join(dir, prefix))) return [];
  return fs.readdirSync(path.join(dir, prefix), { withFileTypes: true }).flatMap((entry) => {
    const relative = path.join(prefix, entry.name);
    if (entry.isDirectory()) return filesIn(dir, relative);
    return entry.isFile() ? [relative] : [];
  });
}

function statOrNull(file) {
  try {
    return fs.statSync(file);
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

const sameFile = (a, b) => !!a && !!b && a.size === b.size && Math.abs(a.mtimeMs - b.mtimeMs) < 1000;

function requireSpace(bytes) {
  const { bavail, bsize } = fs.statfsSync(BACKUP_DIR);
  if (bavail * bsize - bytes < MIN_FREE_BYTES) {
    throw new Error(`not enough disk space: needs ${megabytes(bytes)}, ${megabytes(bavail * bsize)} free`);
  }
}

function verifyDatabase(file) {
  const db = new Database(file, { readonly: true, fileMustExist: true });
  try {
    const result = db.pragma('integrity_check', { simple: true });
    if (result !== 'ok') throw new Error(`damaged database ${file}: ${result}`);
  } finally {
    db.close();
  }
}

/** Consistent copy even while Strapi is writing (SQLite's online backup), then verified. */
async function copyDatabase(target) {
  requireSpace(fs.statSync(DB_FILE).size);
  const db = new Database(DB_FILE, { readonly: true, fileMustExist: true, timeout: 30000 });
  try {
    // All the pages in one step: a write in between would restart the copy.
    await db.backup(target, { progress: () => 0x7fffffff });
  } finally {
    db.close();
  }
  verifyDatabase(target);
}

function copyUploads(target, previous) {
  const pending = [];
  let bytes = 0;
  let total = 0;
  fs.mkdirSync(target, { recursive: true });

  for (const file of filesIn(UPLOADS_DIR)) {
    const source = statOrNull(path.join(UPLOADS_DIR, file));
    if (!source) continue; // Deleted meanwhile.
    total += 1;
    const old = previous && path.join(previous, file);
    if (old && sameFile(source, statOrNull(old))) {
      fs.mkdirSync(path.dirname(path.join(target, file)), { recursive: true });
      fs.linkSync(old, path.join(target, file));
    } else {
      pending.push(file);
      bytes += source.size;
    }
  }

  requireSpace(bytes);
  for (const file of pending) copyFile(path.join(UPLOADS_DIR, file), path.join(target, file));
  return { total, copied: pending.length, bytes };
}

/** Copies keeping the date, which is how unchanged files are recognized. */
function copyFile(source, target) {
  const stat = statOrNull(source);
  if (!stat) return;
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(source, target);
  fs.utimesSync(target, stat.atime, stat.mtime);
}

/** Only after a successful backup, and by count: old backups are never deleted without newer ones. */
function prune(kind) {
  for (const name of backupsOf(kind).slice(0, -KEEP[kind])) {
    fs.rmSync(path.join(BACKUP_DIR, kind, name), { recursive: true, force: true });
    log(`Deleted old backup ${kind}/${name}`);
  }
}

async function createBackup(kind) {
  const parent = path.join(BACKUP_DIR, kind);
  const previous = lastOf(kind);
  const name = nameOf(new Date());
  const target = path.join(parent, name);
  const partial = `${target}.partial`;
  fs.mkdirSync(partial, { recursive: true });

  try {
    // Database first: a file uploaded meanwhile is then just an extra file, not a missing one.
    await copyDatabase(path.join(partial, 'data.db'));
    let detail = 'database';
    if (kind === 'daily') {
      const uploads = copyUploads(path.join(partial, 'uploads'), previous && path.join(parent, previous, 'uploads'));
      detail += `, ${uploads.total} file(s), ${uploads.copied} new (${megabytes(uploads.bytes)})`;
    }
    fs.renameSync(partial, target);
    log(`Created ${kind}/${name}: ${detail}`);
  } catch (error) {
    fs.rmSync(partial, { recursive: true, force: true });
    throw error;
  }
  prune(kind);
  return `${kind}/${name}`;
}

async function boot() {
  if (!fs.existsSync(DB_FILE)) return log('No database yet: nothing to back up before starting');
  const last = lastOf('boot');
  if (last && Date.now() - timeOf(last) < BOOT_MIN_INTERVAL) {
    return log(`Skipped: boot/${last} is less than ${BOOT_MIN_INTERVAL / MINUTE} minutes old`);
  }
  await createBackup('boot');
}

/** Latest time a daily backup should have run. */
function lastScheduled(now) {
  const time = new Date(now);
  time.setUTCHours(HOUR_UTC, 0, 0, 0);
  return time.getTime() > now ? time.getTime() - 24 * HOUR : time.getTime();
}

async function serve() {
  log(`Daily backup at ${HOUR_UTC}:00 UTC in ${BACKUP_DIR}, keeping ${KEEP.daily}`);
  const daily = path.join(BACKUP_DIR, 'daily');
  let retryAt = 0;
  for (;;) {
    const last = lastOf('daily');
    const due = !last || timeOf(last) < lastScheduled(Date.now());
    if (due && Date.now() >= retryAt && fs.existsSync(DB_FILE)) {
      try {
        // Left by a backup that was cut off (container stopped). Only this process writes here on a schedule.
        for (const name of fs.existsSync(daily) ? fs.readdirSync(daily) : []) {
          const old = name.endsWith('.partial') && Date.now() - timeOf(name.slice(0, -8)) > 24 * HOUR;
          if (old) fs.rmSync(path.join(daily, name), { recursive: true, force: true });
        }
        await createBackup('daily');
      } catch (error) {
        retryAt = Date.now() + HOUR;
        console.error('[backup] FAILED, retrying in 1 hour:', error);
      }
    }
    await new Promise((resolve) => setTimeout(resolve, MINUTE));
  }
}

function check() {
  const last = lastOf('daily');
  const healthy = !!last && Date.now() - timeOf(last) < 26 * HOUR;
  log(last ? `Last daily backup: ${last}` : 'No daily backup yet');
  if (!healthy) process.exitCode = 1;
}

function list() {
  for (const kind of ['daily', 'boot']) {
    for (const name of backupsOf(kind)) {
      const size = fs.statSync(path.join(BACKUP_DIR, kind, name, 'data.db')).size;
      console.log(`${kind}/${name}  database ${megabytes(size)}${kind === 'daily' ? ' + files' : ''}`);
    }
  }
}

async function backendIsRunning() {
  try {
    await fetch(`${BACKEND_URL}/_health`, { signal: AbortSignal.timeout(5000) });
    return true;
  } catch {
    return false;
  }
}

async function restore(id) {
  const [kind, name, ...rest] = String(id || '').split('/');
  if (!(kind in KEEP) || rest.length > 0 || !backupsOf(kind).includes(name)) {
    throw new Error(`unknown backup "${id || ''}". Run "node scripts/backup.js list" to see them`);
  }
  if (await backendIsRunning()) {
    throw new Error('the backend is running. Stop its container first, then restore');
  }

  const source = path.join(BACKUP_DIR, kind, name);
  verifyDatabase(path.join(source, 'data.db'));

  // The current database is kept too (not pruned here), so a restore can be undone.
  if (fs.existsSync(DB_FILE)) {
    const safety = path.join(BACKUP_DIR, `before-restore-${nameOf(new Date())}`);
    fs.mkdirSync(safety, { recursive: true });
    for (const suffix of ['', '-journal', '-wal', '-shm']) copyFile(DB_FILE + suffix, path.join(safety, `data.db${suffix}`));
    log(`Current database kept in ${safety}`);
  }

  // Files uploaded after the backup are left in place.
  const uploads = path.join(source, 'uploads');
  let restored = 0;
  for (const file of filesIn(uploads)) {
    const target = path.join(UPLOADS_DIR, file);
    if (sameFile(statOrNull(path.join(uploads, file)), statOrNull(target))) continue;
    copyFile(path.join(uploads, file), target);
    restored += 1;
  }

  fs.copyFileSync(path.join(source, 'data.db'), `${DB_FILE}.restoring`);
  // Leftovers of the old database would corrupt the restored one.
  for (const suffix of ['-journal', '-wal', '-shm']) fs.rmSync(DB_FILE + suffix, { force: true });
  fs.renameSync(`${DB_FILE}.restoring`, DB_FILE);
  log(`Restored ${id}: database and ${restored} file(s). Start the backend again`);
}

async function main() {
  const [command, argument] = process.argv.slice(2);
  const commands = { serve, now: () => createBackup('daily'), boot, list, check, restore: () => restore(argument) };
  if (!Object.hasOwn(commands, command || '')) {
    throw new Error(`usage: node scripts/backup.js ${Object.keys(commands).join(' | ')}`);
  }
  await commands[command]();
}

// Stop at once with the container; an unfinished backup stays as `.partial` and is never used.
for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => process.exit(0));

main().catch((error) => {
  console.error(`[backup] ERROR: ${error.message}`);
  process.exitCode = 1;
});
