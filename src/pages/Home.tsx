import { useState, useEffect, useCallback, useRef } from 'react';
import { Leaf, Box, AlertTriangle, Calendar, Thermometer, X } from 'lucide-react';
import dayjs from 'dayjs';
import StatCard from '../components/StatCard';
import FilterBar from '../components/FilterBar';
import TempChart from '../components/TempChart';
import TurnSuggestionList from '../components/TurnSuggestionList';
import CsvImport from '../components/CsvImport';
import Toast from '../components/Toast';
import { binsApi, analysisApi } from '../services/api';
import type { CompostBin, AnalysisResult, LowDiffRange, DataPointDetail, TurnSuggestion } from '../types';
import { getDateRange, getToday, formatDateCN, getBinColor } from '../utils/format';

interface ToastMessage {
  id: number;
  message: string;
  type: 'error' | 'success' | 'warning';
}

interface ApiError extends Error {
  response?: {
    data?: {
      error?: string;
    };
  };
}

export default function Home() {
  const [bins, setBins] = useState<CompostBin[]>([]);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedBins, setSelectedBins] = useState<string[]>([]);
  const [dateRange, setDateRange] = useState(getDateRange(30));
  const [todayImported, setTodayImported] = useState(0);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [dateRangeError, setDateRangeError] = useState<string | null>(null);
  const [focusBin, setFocusBin] = useState<string | null>(null);
  const [lowDiffRange, setLowDiffRange] = useState<LowDiffRange | null>(null);
  const [isBrushing, setIsBrushing] = useState(false);
  const [dataPointDetail, setDataPointDetail] = useState<DataPointDetail | null>(null);
  const chartRef = useRef<HTMLDivElement>(null);

  const showToast = useCallback((message: string, type: 'error' | 'success' | 'warning' = 'error') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
  }, []);

  const removeToast = useCallback((id: number) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [binsRes, analysisRes] = await Promise.all([
        binsApi.getAll(),
        analysisApi.getAnalysis({
          binNumbers: selectedBins.length > 0 ? selectedBins : undefined,
          startDate: dateRange.startDate,
          endDate: dateRange.endDate,
        }),
      ]);

      if (binsRes.data) {
        setBins(binsRes.data);
      }
      if (analysisRes.data) {
        setAnalysis(analysisRes.data);
      }
    } catch (error) {
      console.error('Failed to load data:', error);
      const apiError = error as ApiError;
      const errorMessage = apiError.response?.data?.error || apiError.message || '数据加载失败，请稍后重试';
      showToast(errorMessage, 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedBins, dateRange, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);



  const handleImportSuccess = () => {
    setTodayImported(prev => prev + 1);
    loadData();
  };

  const handleDateChange = (startDate: string, endDate: string) => {
    if (startDate && endDate && new Date(startDate) > new Date(endDate)) {
      setDateRangeError('开始日期不能大于结束日期');
    } else {
      setDateRangeError(null);
    }
    setDateRange({ startDate, endDate });
  };

  const handleSuggestionClick = (suggestion: TurnSuggestion) => {
    setFocusBin(suggestion.binNumber);
    const records = suggestion.latestRecords;
    if (records.length > 0) {
      const sortedRecords = [...records].sort((a, b) => 
        new Date(a.recordDate).getTime() - new Date(b.recordDate).getTime()
      );
      setLowDiffRange({
        startDate: sortedRecords[0].recordDate,
        endDate: sortedRecords[sortedRecords.length - 1].recordDate,
        consecutiveDays: suggestion.consecutiveLowDiffDays,
      });
    }
    chartRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const clearFocusAndBrush = useCallback(() => {
    setFocusBin(null);
    setLowDiffRange(null);
    setIsBrushing(false);
    setDataPointDetail(null);
  }, []);

  const handleBinChangeWithReset = (bins: string[]) => {
    clearFocusAndBrush();
    setSelectedBins(bins);
  };

  const handleRefreshWithReset = () => {
    clearFocusAndBrush();
    loadData();
  };

  const handleBrushEnd = (startDate: string, endDate: string) => {
    setIsBrushing(false);
    setDateRange({ startDate, endDate });
  };

  const handleBrushStart = () => {
    setIsBrushing(true);
  };

  const handleDataPointClick = (detail: DataPointDetail) => {
    if (focusBin && lowDiffRange) {
      const pointDate = new Date(detail.recordDate);
      const startDate = new Date(lowDiffRange.startDate);
      const endDate = new Date(lowDiffRange.endDate);
      detail.inLowDiffRange = detail.binNumber === focusBin && 
        pointDate >= startDate && pointDate <= endDate;
      if (detail.inLowDiffRange) {
        let consecutiveDays = 1;
        const binRecords = analysis?.dailyAvgDiffs
          .filter(d => d.binNumber === detail.binNumber)
          .sort((a, b) => new Date(a.recordDate).getTime() - new Date(b.recordDate).getTime()) || [];
        const pointIndex = binRecords.findIndex(r => r.recordDate === detail.recordDate);
        for (let i = pointIndex - 1; i >= 0; i--) {
          if (binRecords[i].avgDiff < 5) {
            consecutiveDays++;
          } else {
            break;
          }
        }
        detail.consecutiveDays = consecutiveDays;
      }
    }
    setDataPointDetail(detail);
  };

  const handleConfirmTurnWithReset = async (binId: string) => {
    const bin = bins.find(b => b.id === binId);
    try {
      const response = await binsApi.confirmTurn(binId, getToday());
      if (response.success) {
        showToast('翻堆确认成功', 'success');
        if (bin && focusBin === bin.binNumber) {
          setFocusBin(null);
          setLowDiffRange(null);
        }
      }
      await loadData();
    } catch (error) {
      console.error('Failed to confirm turn:', error);
      const apiError = error as ApiError;
      const errorMessage = apiError.response?.data?.error || apiError.message || '翻堆确认失败，请稍后重试';
      showToast(errorMessage, 'error');
    }
  };

  const totalRecords = analysis?.dailyAvgDiffs.length || 0;
  const binsNeedTurn = analysis?.binsNeedTurn || 0;
  const totalBins = analysis?.totalBins || 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-emerald-50">
      <style>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.5;
          }
        }
        .animate-pulse-slow {
          animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
      `}</style>

      <header className="bg-white/80 backdrop-blur-md border-b border-green-100 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#2D5A27] to-[#558B2F] flex items-center justify-center shadow-lg shadow-[#2D5A27]/25">
                <Leaf className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1
                  className="text-xl font-bold text-gray-800"
                  style={{ fontFamily: '"Noto Serif SC", serif' }}
                >
                  社区堆肥箱翻堆间隔分析系统
                </h1>
                <p className="text-sm text-gray-500">智能监控 · 科学翻堆 · 高效堆肥</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-500">当前日期</p>
              <p className="font-semibold text-[#2D5A27]">{formatDateCN(dayjs().toDate())}</p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {toasts.map(toast => (
          <Toast
            key={toast.id}
            message={toast.message}
            type={toast.type}
            onClose={() => removeToast(toast.id)}
          />
        ))}

        {loading && (
          <div className="flex items-center justify-center py-20">
            <div className="w-12 h-12 border-4 border-[#2D5A27]/20 border-t-[#2D5A27] rounded-full animate-spin" />
            <span className="ml-4 text-gray-500">加载数据中...</span>
          </div>
        )}

        {!loading && (
          <>
            {dateRangeError && (
              <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-red-800 font-medium">{dateRangeError}</p>
                  <p className="text-red-600 text-sm">请检查日期范围设置，避免误以为没有数据</p>
                </div>
              </div>
            )}

            <FilterBar
              bins={bins}
              selectedBins={selectedBins}
              startDate={dateRange.startDate}
              endDate={dateRange.endDate}
              onBinChange={handleBinChangeWithReset}
              onDateChange={handleDateChange}
              onRefresh={handleRefreshWithReset}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
              <StatCard
                title="堆肥箱总数"
                value={`${totalBins} 个`}
                icon={Box}
                color="#2D5A27"
                delay={0}
              />
              <StatCard
                title="建议翻堆"
                value={`${binsNeedTurn} 个`}
                icon={AlertTriangle}
                color="#DC2626"
                delay={100}
              />
              <StatCard
                title="温度记录数"
                value={`${totalRecords} 条`}
                icon={Thermometer}
                color="#7CB342"
                delay={200}
              />
              <StatCard
                title="今日导入"
                value={`${todayImported} 批`}
                icon={Calendar}
                color="#8D6E63"
                delay={300}
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
              <div className="lg:col-span-2" ref={chartRef}>
                <TempChart
                  dailyAvgDiffs={analysis?.dailyAvgDiffs || []}
                  selectedBins={selectedBins}
                  focusBin={focusBin}
                  lowDiffRange={lowDiffRange}
                  isBrushing={isBrushing}
                  onBrushStart={handleBrushStart}
                  onBrushEnd={handleBrushEnd}
                  onDataPointClick={handleDataPointClick}
                />
              </div>
              <div className="space-y-6">
                <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100" style={{ animation: 'fadeInUp 0.6s ease-out 250ms both' }}>
                  <h3 className="text-lg font-semibold text-gray-800 mb-4" style={{ fontFamily: '"Noto Serif SC", serif' }}>
                    翻堆规则说明
                  </h3>
                  <div className="space-y-3 text-sm text-gray-600">
                    <div className="flex items-start gap-3">
                      <span className="w-6 h-6 rounded-full bg-red-100 text-red-600 flex items-center justify-center font-bold text-xs flex-shrink-0">1</span>
                      <p>计算每箱每日堆心与表层温度的<strong className="text-gray-800">温差平均值</strong></p>
                    </div>
                    <div className="flex items-start gap-3">
                      <span className="w-6 h-6 rounded-full bg-red-100 text-red-600 flex items-center justify-center font-bold text-xs flex-shrink-0">2</span>
                      <p>连续 <strong className="text-red-600">3 天</strong> 温差平均值 <strong className="text-red-600">&lt; 5℃</strong></p>
                    </div>
                    <div className="flex items-start gap-3">
                      <span className="w-6 h-6 rounded-full bg-red-100 text-red-600 flex items-center justify-center font-bold text-xs flex-shrink-0">3</span>
                      <p>距离上次翻堆日期 <strong className="text-red-600">≥ 14 天</strong></p>
                    </div>
                    <div className="flex items-start gap-3">
                      <span className="w-6 h-6 rounded-full bg-green-100 text-green-600 flex items-center justify-center font-bold text-xs flex-shrink-0">✓</span>
                      <p>同时满足以上条件，标记为 <strong className="text-[#2D5A27]">「建议翻堆」</strong></p>
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-[#2D5A27] to-[#558B2F] rounded-2xl p-6 shadow-lg text-white" style={{ animation: 'fadeInUp 0.6s ease-out 350ms both' }}>
                  <h3 className="text-lg font-semibold mb-3" style={{ fontFamily: '"Noto Serif SC", serif' }}>
                    翻堆小贴士
                  </h3>
                  <ul className="space-y-2 text-sm text-green-100">
                    <li className="flex items-start gap-2">
                      <span className="text-green-300">•</span>
                      翻堆可增加氧气供应，促进好氧微生物活动
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-green-300">•</span>
                      翻堆时注意将外层物料翻到中心
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-green-300">•</span>
                      如物料过干，可适量洒水调节湿度
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <TurnSuggestionList
                  suggestions={analysis?.turnSuggestions || []}
                  bins={bins}
                  onConfirmTurn={handleConfirmTurnWithReset}
                  onSuggestionClick={handleSuggestionClick}
                  focusBin={focusBin}
                />
              </div>
              <div>
                <CsvImport onImportSuccess={handleImportSuccess} />
              </div>
            </div>

            {dataPointDetail && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setDataPointDetail(null)}>
                <div className="bg-white rounded-2xl p-6 shadow-2xl max-w-md w-full mx-4" onClick={e => e.stopPropagation()}>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-4 h-4 rounded-full"
                        style={{ backgroundColor: getBinColor(dataPointDetail.binNumber) }}
                      />
                      <h3 className="text-lg font-semibold text-gray-800">
                        {dataPointDetail.binNumber} 箱 · {formatDateCN(dataPointDetail.recordDate)}
                      </h3>
                    </div>
                    <button
                      onClick={() => setDataPointDetail(null)}
                      className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                      <X className="w-5 h-5 text-gray-400" />
                    </button>
                  </div>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center py-2 border-b border-gray-100">
                      <span className="text-gray-600">堆心温度</span>
                      <span className="font-semibold text-gray-800">{dataPointDetail.avgCoreTemp}℃</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-gray-100">
                      <span className="text-gray-600">表层温度</span>
                      <span className="font-semibold text-gray-800">{dataPointDetail.avgSurfaceTemp}℃</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-gray-100">
                      <span className="text-gray-600">温差</span>
                      <span className={`font-semibold ${dataPointDetail.avgDiff < 5 ? 'text-red-600' : 'text-[#2D5A27]'}`}>
                        {dataPointDetail.avgDiff}℃
                      </span>
                    </div>
                    {dataPointDetail.inLowDiffRange && dataPointDetail.consecutiveDays && (
                      <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-xl">
                        <p className="text-red-700 font-medium">
                          ⚠️ 已连续 {dataPointDetail.consecutiveDays} 天低于阈值
                        </p>
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => setDataPointDetail(null)}
                    className="w-full mt-6 py-3 bg-gradient-to-r from-[#2D5A27] to-[#3F7D34] text-white rounded-xl font-medium hover:from-[#3F7D34] hover:to-[#558B2F] transition-all"
                  >
                    关闭
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      <footer className="mt-12 py-6 border-t border-gray-100 bg-white/50">
        <div className="max-w-7xl mx-auto px-6 text-center text-sm text-gray-400">
          <p>社区堆肥箱翻堆间隔分析系统 · 助力社区有机废弃物资源化利用</p>
        </div>
      </footer>
    </div>
  );
}
