import sqlite3 from 'sqlite3';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataDir = path.join(__dirname, '..', '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'compost.db');
const db = new sqlite3.Database(dbPath);

function generateId(): string {
  return Math.random().toString(36).substring(2, 15);
}

function initDatabase(): Promise<void> {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      db.run(`
        CREATE TABLE IF NOT EXISTS compost_bins (
          id TEXT PRIMARY KEY,
          bin_number TEXT UNIQUE NOT NULL,
          volume INTEGER NOT NULL,
          last_turn_date TEXT NOT NULL,
          created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
      `);

      db.run(`
        CREATE TABLE IF NOT EXISTS temperature_records (
          id TEXT PRIMARY KEY,
          bin_number TEXT NOT NULL,
          record_date TEXT NOT NULL,
          core_temp REAL NOT NULL,
          surface_temp REAL NOT NULL,
          created_at TEXT DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(bin_number, record_date)
        )
      `);

      db.run(`CREATE INDEX IF NOT EXISTS idx_temp_bin_date ON temperature_records(bin_number, record_date)`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_temp_date ON temperature_records(record_date)`);

      db.get('SELECT COUNT(*) as count FROM compost_bins', (err, row: any) => {
        if (err) {
          reject(err);
          return;
        }
        if (row.count === 0) {
          seedData().then(resolve).catch(reject);
        } else {
          resolve();
        }
      });
    });
  });
}

function seedData(): Promise<void> {
  return new Promise((resolve, reject) => {
    const bins = [
      { id: 'bin001', binNumber: 'A-01', volume: 500, lastTurnDate: '2026-05-15' },
      { id: 'bin002', binNumber: 'A-02', volume: 500, lastTurnDate: '2026-05-20' },
      { id: 'bin003', binNumber: 'B-01', volume: 800, lastTurnDate: '2026-05-10' },
      { id: 'bin004', binNumber: 'B-02', volume: 800, lastTurnDate: '2026-05-25' },
      { id: 'bin005', binNumber: 'C-01', volume: 600, lastTurnDate: '2026-05-18' },
    ];

    const insertBinStmt = db.prepare(
      'INSERT INTO compost_bins (id, bin_number, volume, last_turn_date) VALUES (?, ?, ?, ?)'
    );

    bins.forEach(bin => {
      insertBinStmt.run(bin.id, bin.binNumber, bin.volume, bin.lastTurnDate);
    });

    insertBinStmt.finalize();

    const insertTempStmt = db.prepare(
      'INSERT INTO temperature_records (id, bin_number, record_date, core_temp, surface_temp) VALUES (?, ?, ?, ?, ?)'
    );

    const baseDate = new Date('2026-05-08');
    const binPatterns: Record<string, { coreBase: number; surfaceBase: number; trend: 'stable' | 'declining' | 'rising' }> = {
      'A-01': { coreBase: 58, surfaceBase: 38, trend: 'declining' },
      'A-02': { coreBase: 62, surfaceBase: 40, trend: 'stable' },
      'B-01': { coreBase: 55, surfaceBase: 36, trend: 'declining' },
      'B-02': { coreBase: 65, surfaceBase: 42, trend: 'rising' },
      'C-01': { coreBase: 56, surfaceBase: 37, trend: 'stable' },
    };

    db.serialize(() => {
      for (let day = 0; day < 30; day++) {
        const currentDate = new Date(baseDate);
        currentDate.setDate(currentDate.getDate() + day);
        const dateStr = currentDate.toISOString().split('T')[0];

        bins.forEach(bin => {
          const pattern = binPatterns[bin.binNumber];
          let coreTemp = pattern.coreBase;
          let surfaceTemp = pattern.surfaceBase;

          if (pattern.trend === 'declining') {
            coreTemp -= day * 0.4;
            surfaceTemp += day * 0.15;
          } else if (pattern.trend === 'rising') {
            coreTemp += day * 0.3;
            surfaceTemp += day * 0.2;
          } else {
            coreTemp += (Math.random() - 0.5) * 4;
            surfaceTemp += (Math.random() - 0.5) * 2;
          }

          coreTemp += (Math.random() - 0.5) * 3;
          surfaceTemp += (Math.random() - 0.5) * 2;

          if (bin.binNumber === 'A-01' && day > 20) {
            coreTemp = 42 + Math.random() * 3;
            surfaceTemp = 39 + Math.random() * 2;
          }
          if (bin.binNumber === 'B-01' && day > 15) {
            coreTemp = 44 + Math.random() * 3;
            surfaceTemp = 40 + Math.random() * 2;
          }

          const id = generateId();
          insertTempStmt.run(id, bin.binNumber, dateStr, Math.round(coreTemp * 10) / 10, Math.round(surfaceTemp * 10) / 10);
        });
      }

      insertTempStmt.finalize(err => {
        if (err) reject(err);
        else resolve();
      });
    });
  });
}

export { db, initDatabase, generateId };
