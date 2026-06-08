import { db } from '../db/index.js';
import type { CompostBin, DailyAvgDiff, TurnSuggestion, AnalysisResult } from '../types/index.js';

function daysBetween(date1: string, date2: string): number {
  const d1 = new Date(date1);
  const d2 = new Date(date2);
  const diffTime = Math.abs(d2.getTime() - d1.getTime());
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

export function getDailyAvgDiffs(
  binNumbers?: string[],
  startDate?: string,
  endDate?: string
): Promise<DailyAvgDiff[]> {
  return new Promise((resolve, reject) => {
    let sql = `
      SELECT
        bin_number as binNumber,
        record_date as recordDate,
        AVG(core_temp - surface_temp) as avgDiff,
        AVG(core_temp) as avgCoreTemp,
        AVG(surface_temp) as avgSurfaceTemp
      FROM temperature_records
      WHERE 1=1
    `;
    const params: any[] = [];

    if (binNumbers && binNumbers.length > 0) {
      const placeholders = binNumbers.map(() => '?').join(',');
      sql += ` AND bin_number IN (${placeholders})`;
      params.push(...binNumbers);
    }

    if (startDate) {
      sql += ` AND record_date >= ?`;
      params.push(startDate);
    }

    if (endDate) {
      sql += ` AND record_date <= ?`;
      params.push(endDate);
    }

    sql += ` GROUP BY bin_number, record_date ORDER BY binNumber, recordDate`;

    db.all(sql, params, (err, rows: any[]) => {
      if (err) {
        reject(err);
      } else {
        resolve(rows.map(row => ({
          ...row,
          avgDiff: Math.round(row.avgDiff * 10) / 10,
          avgCoreTemp: Math.round(row.avgCoreTemp * 10) / 10,
          avgSurfaceTemp: Math.round(row.avgSurfaceTemp * 10) / 10,
        })));
      }
    });
  });
}

export function getAllBins(): Promise<CompostBin[]> {
  return new Promise((resolve, reject) => {
    db.all(
      `SELECT id, bin_number as binNumber, volume, last_turn_date as lastTurnDate, created_at as createdAt 
       FROM compost_bins ORDER BY bin_number`,
      (err, rows: any[]) => {
        if (err) reject(err);
        else resolve(rows);
      }
    );
  });
}

const DATA_EXPIRE_DAYS = 3;

export async function getAnalysis(
  binNumbers?: string[],
  startDate?: string,
  endDate?: string
): Promise<AnalysisResult> {
  const bins = await getAllBins();
  const dailyAvgDiffs = await getDailyAvgDiffs(binNumbers, startDate, endDate);

  const today = new Date().toISOString().split('T')[0];
  const turnSuggestions: TurnSuggestion[] = [];

  const binsWithData = new Set(dailyAvgDiffs.map(d => d.binNumber));

  for (const bin of bins) {
    if (binNumbers && binNumbers.length > 0 && !binNumbers.includes(bin.binNumber)) {
      continue;
    }

    const binRecords = dailyAvgDiffs
      .filter(d => d.binNumber === bin.binNumber)
      .sort((a, b) => new Date(b.recordDate).getTime() - new Date(a.recordDate).getTime());

    if (binRecords.length === 0) continue;

    const latestRecordDate = binRecords[0].recordDate;
    const daysSinceLatestRecord = daysBetween(latestRecordDate, today);
    const isDataExpired = daysSinceLatestRecord > DATA_EXPIRE_DAYS;

    let consecutiveLowDiff = 0;
    const latestRecords: DailyAvgDiff[] = [];

    for (const record of binRecords) {
      if (record.avgDiff < 5) {
        consecutiveLowDiff++;
        latestRecords.push(record);
        if (consecutiveLowDiff >= 3) {
          break;
        }
      } else {
        consecutiveLowDiff = 0;
        latestRecords.length = 0;
      }
    }

    const daysSinceLastTurn = daysBetween(bin.lastTurnDate, today);

    if (consecutiveLowDiff >= 3 && daysSinceLastTurn >= 14) {
      turnSuggestions.push({
        binNumber: bin.binNumber,
        volume: bin.volume,
        lastTurnDate: bin.lastTurnDate,
        daysSinceLastTurn,
        consecutiveLowDiffDays: consecutiveLowDiff,
        latestRecords,
        isDataExpired,
        daysSinceLatestRecord,
      });
    }
  }

  let totalBins: number;
  if (binNumbers && binNumbers.length > 0) {
    totalBins = binNumbers.filter(b => binsWithData.has(b)).length;
  } else {
    totalBins = binsWithData.size;
  }

  return {
    totalBins,
    binsNeedTurn: turnSuggestions.length,
    dailyAvgDiffs,
    turnSuggestions,
  };
}

export function updateLastTurnDate(binId: string, turnDate: string): Promise<CompostBin> {
  return new Promise((resolve, reject) => {
    db.run(
      `UPDATE compost_bins SET last_turn_date = ? WHERE id = ?`,
      [turnDate, binId],
      function (err) {
        if (err) {
          reject(err);
        } else if (this.changes === 0) {
          reject(new Error('Bin not found'));
        } else {
          db.get(
            `SELECT id, bin_number as binNumber, volume, last_turn_date as lastTurnDate, created_at as createdAt 
             FROM compost_bins WHERE id = ?`,
            [binId],
            (err, row: any) => {
              if (err) reject(err);
              else resolve(row);
            }
          );
        }
      }
    );
  });
}
