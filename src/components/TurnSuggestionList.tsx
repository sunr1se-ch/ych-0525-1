import { useState } from 'react';
import { AlertTriangle, Check, Calendar, Thermometer, ArrowRight, Crosshair } from 'lucide-react';
import type { TurnSuggestion, CompostBin } from '../types';
import { formatDateCN, getBinColor } from '../utils/format';

interface TurnSuggestionListProps {
  suggestions: TurnSuggestion[];
  bins: CompostBin[];
  onConfirmTurn: (binId: string) => Promise<void>;
  onSuggestionClick?: (suggestion: TurnSuggestion) => void;
  focusBin?: string | null;
}

export default function TurnSuggestionList({
  suggestions,
  bins,
  onConfirmTurn,
  onSuggestionClick,
  focusBin,
}: TurnSuggestionListProps) {
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  const handleConfirm = async (suggestion: TurnSuggestion) => {
    const bin = bins.find(b => b.binNumber === suggestion.binNumber);
    if (!bin) return;

    setConfirmingId(bin.id);
    try {
      await onConfirmTurn(bin.id);
    } finally {
      setConfirmingId(null);
    }
  };

  return (
    <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100" style={{ animation: 'fadeInUp 0.6s ease-out 300ms both' }}>
      <div className="flex items-center gap-2 mb-6">
        <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center">
          <AlertTriangle className="w-5 h-5 text-red-500" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-gray-800" style={{ fontFamily: '"Noto Serif SC", serif' }}>
            建议翻堆列表
          </h3>
          <p className="text-sm text-gray-500">
            连续 3 天温差 &lt; 5℃ 且距上次翻堆 ≥ 14 天
          </p>
        </div>
      </div>

      {suggestions.length === 0 ? (
        <div className="text-center py-12">
          <div className="w-16 h-16 mx-auto rounded-full bg-green-50 flex items-center justify-center mb-4">
            <Check className="w-8 h-8 text-green-500" />
          </div>
          <p className="text-gray-500 font-medium">暂无需要翻堆的堆肥箱</p>
          <p className="text-sm text-gray-400 mt-1">所有堆肥箱状态良好</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">箱号</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">容积</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">上次翻堆</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">距今天数</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">连续低温差</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">近期温差</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-600">操作</th>
              </tr>
            </thead>
            <tbody>
              {suggestions.map((suggestion, index) => (
                <tr
                  key={suggestion.binNumber}
                  className={`border-b border-gray-50 transition-colors cursor-pointer ${
                    focusBin === suggestion.binNumber
                      ? 'bg-[#2D5A27]/10 ring-2 ring-[#2D5A27] ring-inset'
                      : 'hover:bg-red-50/30'
                  }`}
                  onClick={() => onSuggestionClick?.(suggestion)}
                  style={{
                    animation: `fadeInUp 0.4s ease-out ${400 + index * 100}ms both`,
                    animationFillMode: 'backwards',
                  }}
                >
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: getBinColor(suggestion.binNumber) }}
                      />
                      <span className="font-semibold text-gray-800">{suggestion.binNumber}</span>
                      {focusBin === suggestion.binNumber && (
                        <Crosshair className="w-4 h-4 text-[#2D5A27]" />
                      )}
                      {suggestion.isDataExpired && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600 ml-1">
                          数据已过期
                        </span>
                      )}
                    </div>
                    {suggestion.isDataExpired && suggestion.daysSinceLatestRecord && (
                      <p className="text-xs text-gray-500 mt-1">
                        最新测温数据为 {suggestion.daysSinceLatestRecord} 天前
                      </p>
                    )}
                  </td>
                  <td className="py-4 px-4 text-gray-600">{suggestion.volume}L</td>
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-1 text-gray-600">
                      <Calendar className="w-4 h-4 text-gray-400" />
                      {formatDateCN(suggestion.lastTurnDate)}
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700">
                      {suggestion.daysSinceLastTurn} 天
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-orange-100 text-orange-700">
                      连续 {suggestion.consecutiveLowDiffDays} 天
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-1">
                      {suggestion.latestRecords.slice().reverse().map((record, i) => (
                        <div key={i} className="flex items-center">
                          <span className="text-xs font-medium text-gray-600">
                            {record.avgDiff}℃
                          </span>
                          {i < suggestion.latestRecords.length - 1 && (
                            <ArrowRight className="w-3 h-3 text-gray-300 mx-0.5" />
                          )}
                        </div>
                      ))}
                    </div>
                  </td>
                  <td className="py-4 px-4 text-right">
                    <button
                      onClick={(e) => { e.stopPropagation(); handleConfirm(suggestion); }}
                      disabled={confirmingId === bins.find(b => b.binNumber === suggestion.binNumber)?.id}
                      className="px-4 py-2 bg-gradient-to-r from-[#2D5A27] to-[#3F7D34] text-white rounded-lg text-sm font-medium hover:from-[#3F7D34] hover:to-[#558B2F] hover:scale-105 active:scale-95 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center gap-1.5 ml-auto"
                    >
                      <Thermometer className="w-4 h-4" />
                      {confirmingId === bins.find(b => b.binNumber === suggestion.binNumber)?.id
                        ? '确认中...'
                        : '确认翻堆'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
