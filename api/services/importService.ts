import fs from 'fs';
import csv from 'csv-parser';
import { db, generateId } from '../db/index.js';
import type { ImportResult } from '../types/index.js';

interface CsvRow {
  箱号: string;
  记录日期: string;
  堆心温度: string;
  表层温度: string;
}

export function importTemperatureCsv(filePath: string): Promise<ImportResult> {
  return new Promise((resolve, reject) => {
    const results: ImportResult = {
      success: true,
      imported: 0,
      errors: [],
    };

    const validBins = new Set<string>();
    db.all('SELECT bin_number FROM compost_bins', (err, rows: any[]) => {
      if (err) {
        reject(err);
        return;
      }
      rows.forEach(row => validBins.add(row.bin_number));

      const records: { binNumber: string; recordDate: string; coreTemp: number; surfaceTemp: number }[] = [];
      let lineNumber = 1;

      fs.createReadStream(filePath)
        .pipe(csv())
        .on('data', (data: CsvRow) => {
          lineNumber++;
          try {
            const binNumber = data['箱号']?.trim();
            const recordDate = data['记录日期']?.trim();
            const coreTemp = parseFloat(data['堆心温度']?.trim());
            const surfaceTemp = parseFloat(data['表层温度']?.trim());

            if (!binNumber || !recordDate || isNaN(coreTemp) || isNaN(surfaceTemp)) {
              results.errors.push(`第 ${lineNumber} 行：数据格式错误`);
              return;
            }

            if (!validBins.has(binNumber)) {
              results.errors.push(`第 ${lineNumber} 行：箱号 ${binNumber} 不存在`);
              return;
            }

            const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
            if (!dateRegex.test(recordDate)) {
              results.errors.push(`第 ${lineNumber} 行：日期格式错误，应为 YYYY-MM-DD`);
              return;
            }

            records.push({ binNumber, recordDate, coreTemp, surfaceTemp });
          } catch (e) {
            results.errors.push(`第 ${lineNumber} 行：解析错误`);
          }
        })
        .on('end', () => {
          const totalRows = records.length + results.errors.length;
          const stmt = db.prepare(
            `INSERT OR REPLACE INTO temperature_records (id, bin_number, record_date, core_temp, surface_temp) 
             VALUES (?, ?, ?, ?, ?)`
          );

          db.serialize(() => {
            records.forEach(record => {
              try {
                const id = generateId();
                stmt.run(id, record.binNumber, record.recordDate, record.coreTemp, record.surfaceTemp);
                results.imported++;
              } catch (e) {
                results.errors.push(`导入失败：${record.binNumber} ${record.recordDate}`);
              }
            });

            stmt.finalize(err => {
              if (err) {
                results.success = false;
                results.errors.push(err.message);
              } else if (results.imported === 0 && totalRows > 0) {
                results.success = false;
              } else if (results.errors.length > 0 && results.imported > 0) {
                results.success = true;
              }
              fs.unlinkSync(filePath);
              resolve(results);
            });
          });
        })
        .on('error', (err) => {
          results.success = false;
          results.errors.push(`文件读取错误：${err.message}`);
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
          }
          resolve(results);
        });
    });
  });
}
