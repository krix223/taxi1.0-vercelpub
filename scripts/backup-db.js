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

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.join(__dirname, '..');

const DB_PATH = process.env.DB_PATH || path.join(ROOT_DIR, 'data', 'app.db');
const BACKUP_DIR = process.env.BACKUP_DIR || path.join(ROOT_DIR, 'backups');
const MAX_BACKUPS = parseInt(process.env.MAX_BACKUPS || '30', 10); // Keep 30 days of backups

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

function createBackup() {
  try {
    // Check if database exists
    if (!fs.existsSync(DB_PATH)) {
      console.error(`[Backup] Database not found at: ${DB_PATH}`);
      process.exit(1);
    }

    // Ensure backup directory exists
    ensureDir(BACKUP_DIR);

    // Create backup filename with timestamp
    const timestamp = getTimestamp();
    const backupName = `app-${timestamp}.db`;
    const backupPath = path.join(BACKUP_DIR, backupName);

    // Copy database file
    fs.copyFileSync(DB_PATH, backupPath);

    // Get file sizes for logging
    const originalSize = (fs.statSync(DB_PATH).size / 1024 / 1024).toFixed(2);
    const backupSize = (fs.statSync(backupPath).size / 1024 / 1024).toFixed(2);

    console.log('[Backup] ✓ Backup created successfully');
    console.log(`[Backup] Source: ${DB_PATH} (${originalSize} MB)`);
    console.log(`[Backup] Destination: ${backupPath} (${backupSize} MB)`);

    // Cleanup old backups
    cleanupOldBackups();

    // Log backup count
    const remainingBackups = fs.readdirSync(BACKUP_DIR)
      .filter(f => f.startsWith('app-') && f.endsWith('.db')).length;
    console.log(`[Backup] Total backups stored: ${remainingBackups}`);

    return backupPath;
  } catch (error) {
    console.error('[Backup] ✗ Backup failed:', error.message);
    process.exit(1);
  }
}

// Run backup
console.log('[Backup] Starting database backup...');
createBackup();
