#!/usr/bin/env node
/**
 * Database Backup Script
 * Creates timestamped backups of the SQLite database
 * Run manually: node scripts/backup-db.js
 * Or set up as a cron job for automated backups
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.join(__dirname, '..');

const DB_PATH = process.env.DB_PATH || path.join(ROOT_DIR, 'data', 'app.db');
const BACKUP_DIR = process.env.BACKUP_DIR || path.join(ROOT_DIR, 'backups');
const DUMP_DIR = process.env.DUMP_DIR || path.join(ROOT_DIR, 'backups', 'dumps');
const MAX_BACKUPS = parseInt(process.env.MAX_BACKUPS || '30', 10); // Keep 30 days of backups
const MAX_DUMPS = parseInt(process.env.MAX_DUMPS || '30', 10); // Keep 30 days of SQL dumps

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    console.log(`[Backup] Created backup directory: ${dir}`);
  }
}

function getTimestamp() {
  const now = new Date();
  return now.toISOString().replace(/[:.]/g, '-').slice(0, 19);
}

function cleanupOldBackups() {
  try {
    const files = fs.readdirSync(BACKUP_DIR)
      .filter(f => f.startsWith('app-') && f.endsWith('.db'))
      .map(f => ({
        name: f,
        path: path.join(BACKUP_DIR, f),
        stat: fs.statSync(path.join(BACKUP_DIR, f))
      }))
      .sort((a, b) => b.stat.mtime - a.stat.mtime); // Newest first

    if (files.length > MAX_BACKUPS) {
      const toDelete = files.slice(MAX_BACKUPS);
      for (const file of toDelete) {
        fs.unlinkSync(file.path);
        console.log(`[Backup] Deleted old backup: ${file.name}`);
      }
    }
  } catch (e) {
    console.error('[Backup] Cleanup error:', e.message);
  }
}

function cleanupOldDumps() {
  try {
    const files = fs.readdirSync(DUMP_DIR)
      .filter(f => f.startsWith('app-') && f.endsWith('.sql'))
      .map(f => ({
        name: f,
        path: path.join(DUMP_DIR, f),
        stat: fs.statSync(path.join(DUMP_DIR, f))
      }))
      .sort((a, b) => b.stat.mtime - a.stat.mtime); // Newest first

    if (files.length > MAX_DUMPS) {
      const toDelete = files.slice(MAX_DUMPS);
      for (const file of toDelete) {
        fs.unlinkSync(file.path);
        console.log(`[Backup] Deleted old SQL dump: ${file.name}`);
      }
    }
  } catch (e) {
    console.error('[Backup] SQL dump cleanup error:', e.message);
  }
}

function verifyIntegrity(dbPath) {
  try {
    const output = execSync(`sqlite3 "${dbPath}" "PRAGMA integrity_check;"`, {
      encoding: 'utf8',
      timeout: 30000
    }).trim();

    if (output === 'ok') {
      console.log('[Backup] ✓ Integrity check passed');
      return true;
    } else {
      console.error('[Backup] ✗ Integrity check failed:', output);
      return false;
    }
  } catch (error) {
    console.error('[Backup] ✗ Integrity check error:', error.message);
    return false;
  }
}

function createSqlDump(timestamp) {
  try {
    ensureDir(DUMP_DIR);

    const dumpName = `app-${timestamp}.sql`;
    const dumpPath = path.join(DUMP_DIR, dumpName);

    // Create SQL dump with schema and data
    const dumpOutput = execSync(
      `sqlite3 "${DB_PATH}" ".dump"`,
      { encoding: 'utf8', timeout: 60000 }
    );

    fs.writeFileSync(dumpPath, dumpOutput, 'utf8');

    const dumpSize = (fs.statSync(dumpPath).size / 1024).toFixed(2);
    console.log(`[Backup] ✓ SQL dump created: ${dumpName} (${dumpSize} KB)`);

    // Cleanup old dumps
    cleanupOldDumps();

    return dumpPath;
  } catch (error) {
    console.error('[Backup] ✗ SQL dump failed:', error.message);
    return null;
  }
}

function createBackup() {
  try {
    // Check if database exists
    if (!fs.existsSync(DB_PATH)) {
      console.error(`[Backup] Database not found at: ${DB_PATH}`);
      process.exit(1);
    }

    // STEP 1: Verify source database integrity
    console.log('[Backup] Checking source database integrity...');
    if (!verifyIntegrity(DB_PATH)) {
      console.error('[Backup] ✗ Source database is corrupt, aborting backup');
      process.exit(1);
    }

    // Ensure backup directories exist
    ensureDir(BACKUP_DIR);
    ensureDir(DUMP_DIR);

    // Create backup filename with timestamp
    const timestamp = getTimestamp();
    const backupName = `app-${timestamp}.db`;
    const backupPath = path.join(BACKUP_DIR, backupName);

    // STEP 2: Copy database file
    fs.copyFileSync(DB_PATH, backupPath);

    // Get file sizes for logging
    const originalSize = (fs.statSync(DB_PATH).size / 1024 / 1024).toFixed(2);
    const backupSize = (fs.statSync(backupPath).size / 1024 / 1024).toFixed(2);

    console.log('[Backup] ✓ Backup file created');
    console.log(`[Backup] Source: ${DB_PATH} (${originalSize} MB)`);
    console.log(`[Backup] Destination: ${backupPath} (${backupSize} MB)`);

    // STEP 3: Verify backup integrity
    console.log('[Backup] Verifying backup integrity...');
    if (!verifyIntegrity(backupPath)) {
      console.error('[Backup] ✗ Backup integrity check failed, removing corrupt backup');
      fs.unlinkSync(backupPath);
      process.exit(1);
    }

    // STEP 4: Create SQL dump as failsafe
    console.log('[Backup] Creating SQL dump...');
    const dumpPath = createSqlDump(timestamp);

    // Cleanup old backups
    cleanupOldBackups();

    // Log backup count
    const remainingBackups = fs.readdirSync(BACKUP_DIR)
      .filter(f => f.startsWith('app-') && f.endsWith('.db')).length;
    const remainingDumps = fs.readdirSync(DUMP_DIR)
      .filter(f => f.startsWith('app-') && f.endsWith('.sql')).length;
    console.log(`[Backup] Total backups stored: ${remainingBackups}`);
    console.log(`[Backup] Total SQL dumps stored: ${remainingDumps}`);

    return { backupPath, dumpPath };
  } catch (error) {
    console.error('[Backup] ✗ Backup failed:', error.message);
    process.exit(1);
  }
}

// Run backup
console.log('[Backup] Starting database backup...');
createBackup();
