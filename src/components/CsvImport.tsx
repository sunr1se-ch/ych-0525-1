import { useState, useRef } from 'react';
import { Upload, FileText, CheckCircle, XCircle, Loader2, Download, AlertTriangle } from 'lucide-react';
import { temperaturesApi } from '../services/api';
import type { ImportResult } from '../types';

interface ApiError extends Error {
  response?: {
    data?: {
      error?: string;
    };
  };
}

interface CsvImportProps {
  onImportSuccess: () => void;
}

export default function CsvImport({ onImportSuccess }: CsvImportProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFile(files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFile(files[0]);
    }
  };

  const handleFile = async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setResult({ success: false, imported: 0, errors: ['请选择 CSV 文件'] });
      return;
    }

    setIsImporting(true);
    setResult(null);

    try {
      const response = await temperaturesApi.importCsv(file);
      if (response.data) {
        setResult(response.data);
        if (response.data.success && response.data.imported > 0) {
          onImportSuccess();
        }
      }
    } catch (err) {
      const apiError = err as ApiError;
      setResult({
        success: false,
        imported: 0,
        errors: [apiError.response?.data?.error || apiError.message || '导入失败'],
      });
    } finally {
      setIsImporting(false);
    }
  };

  const downloadSample = () => {
    const content = '箱号,记录日期,堆心温度,表层温度\nA-01,2026-06-01,55.2,38.5\nA-01,2026-06-02,54.8,39.1\nA-02,2026-06-01,62.3,40.2\n';
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'temperature_sample.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100" style={{ animation: 'fadeInUp 0.6s ease-out 400ms both' }}>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-[#2D5A27]/10 flex items-center justify-center">
            <Upload className="w-5 h-5 text-[#2D5A27]" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-800" style={{ fontFamily: '"Noto Serif SC", serif' }}>
              导入测温记录
            </h3>
            <p className="text-sm text-gray-500">
              支持 CSV 格式，列顺序：箱号、记录日期、堆心温度、表层温度
            </p>
          </div>
        </div>
        <button
          onClick={downloadSample}
          className="flex items-center gap-1.5 px-4 py-2 text-sm text-[#2D5A27] hover:bg-[#2D5A27]/5 rounded-lg transition-colors"
        >
          <Download className="w-4 h-4" />
          下载示例
        </button>
      </div>

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-200 ${
          isDragging
            ? 'border-[#2D5A27] bg-[#2D5A27]/5'
            : 'border-gray-200 hover:border-[#2D5A27]/50 hover:bg-gray-50'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          onChange={handleFileSelect}
          className="hidden"
        />

        {isImporting ? (
          <div className="flex flex-col items-center">
            <Loader2 className="w-12 h-12 text-[#2D5A27] animate-spin mb-4" />
            <p className="text-gray-600 font-medium">正在导入数据...</p>
          </div>
        ) : (
          <>
            <div className="w-16 h-16 mx-auto rounded-full bg-gray-100 flex items-center justify-center mb-4">
              <FileText className="w-8 h-8 text-gray-400" />
            </div>
            <p className="text-gray-700 font-medium mb-1">
              拖拽 CSV 文件到此处，或点击选择文件
            </p>
            <p className="text-sm text-gray-400">
              支持 .csv 格式，最大 5MB
            </p>
          </>
        )}
      </div>

      {result && (
        <div
          className={`mt-4 p-4 rounded-xl ${
            result.success && result.errors.length === 0
              ? 'bg-green-50 border border-green-200'
              : result.success && result.errors.length > 0
              ? 'bg-amber-50 border border-amber-200'
              : 'bg-red-50 border border-red-200'
          }`}
        >
          <div className="flex items-start gap-3">
            {result.success && result.errors.length === 0 ? (
              <CheckCircle className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
            ) : result.success && result.errors.length > 0 ? (
              <AlertTriangle className="w-5 h-5 text-amber-500 mt-0.5 flex-shrink-0" />
            ) : (
              <XCircle className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" />
            )}
            <div className="flex-1">
              <p className={`font-medium ${
                result.success && result.errors.length === 0
                  ? 'text-green-800'
                  : result.success && result.errors.length > 0
                  ? 'text-amber-800'
                  : 'text-red-800'
              }`}>
                {result.success && result.errors.length === 0
                  ? `导入成功！共导入 ${result.imported} 条记录`
                  : result.success && result.errors.length > 0
                  ? `部分成功！已导入 ${result.imported} 条，${result.errors.length} 条失败`
                  : result.imported > 0
                  ? `导入部分失败，成功导入 ${result.imported} 条`
                  : '导入失败'}
              </p>
              {result.errors.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {result.errors.slice(0, 5).map((error, i) => (
                    <li
                      key={i}
                      className={`text-sm ${
                        result.success && result.errors.length === 0
                          ? 'text-green-600'
                          : result.success && result.errors.length > 0
                          ? 'text-amber-600'
                          : 'text-red-600'
                      }`}
                    >
                      • {error}
                    </li>
                  ))}
                  {result.errors.length > 5 && (
                    <li className="text-sm text-gray-500">
                      还有 {result.errors.length - 5} 条错误...
                    </li>
                  )}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
