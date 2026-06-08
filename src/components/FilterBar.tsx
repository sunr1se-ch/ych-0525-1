import { useState } from 'react';
import { Search, Calendar, RefreshCw, ChevronDown, X } from 'lucide-react';
import type { CompostBin } from '../types';

interface FilterBarProps {
  bins: CompostBin[];
  selectedBins: string[];
  startDate: string;
  endDate: string;
  onBinChange: (bins: string[]) => void;
  onDateChange: (start: string, end: string) => void;
  onRefresh: () => void;
}

export default function FilterBar({
  bins,
  selectedBins,
  startDate,
  endDate,
  onBinChange,
  onDateChange,
  onRefresh,
}: FilterBarProps) {
  const [binDropdownOpen, setBinDropdownOpen] = useState(false);

  const toggleBin = (binNumber: string) => {
    if (selectedBins.includes(binNumber)) {
      onBinChange(selectedBins.filter(b => b !== binNumber));
    } else {
      onBinChange([...selectedBins, binNumber]);
    }
  };

  const selectAll = () => {
    onBinChange(bins.map(b => b.binNumber));
  };

  const clearAll = () => {
    onBinChange([]);
  };

  return (
    <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100 mb-6">
      <div className="flex flex-wrap items-center gap-6">
        <div className="relative flex-1 min-w-[280px]">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <Search className="w-4 h-4 inline mr-1" />
            堆肥箱筛选
          </label>
          <div className="relative">
            <button
              onClick={() => setBinDropdownOpen(!binDropdownOpen)}
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-left flex items-center justify-between hover:border-[#2D5A27] transition-colors"
            >
              <span className="text-gray-700">
                {selectedBins.length === 0
                  ? '全部堆肥箱'
                  : selectedBins.length === bins.length
                  ? `全部堆肥箱 (${bins.length}个)`
                  : `已选 ${selectedBins.length} 个`}
              </span>
              <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform ${binDropdownOpen ? 'rotate-180' : ''}`} />
            </button>
            {binDropdownOpen && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-200 rounded-xl shadow-xl z-50 overflow-hidden">
                <div className="p-3 border-b border-gray-100 flex justify-between">
                  <button onClick={selectAll} className="text-sm text-[#2D5A27] hover:underline">全选</button>
                  <button onClick={clearAll} className="text-sm text-gray-500 hover:underline">清空</button>
                </div>
                <div className="max-h-60 overflow-y-auto">
                  {bins.map(bin => (
                    <label
                      key={bin.id}
                      className="flex items-center px-4 py-3 hover:bg-gray-50 cursor-pointer transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={selectedBins.includes(bin.binNumber)}
                        onChange={() => toggleBin(bin.binNumber)}
                        className="w-4 h-4 text-[#2D5A27] border-gray-300 rounded focus:ring-[#2D5A27]"
                      />
                      <span className="ml-3 font-medium text-gray-700">{bin.binNumber}</span>
                      <span className="ml-auto text-sm text-gray-400">{bin.volume}L</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 min-w-[320px]">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <Calendar className="w-4 h-4 inline mr-1" />
            日期范围
          </label>
          <div className="flex items-center gap-3">
            <input
              type="date"
              value={startDate}
              onChange={e => onDateChange(e.target.value, endDate)}
              className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#2D5A27] focus:ring-2 focus:ring-[#2D5A27]/20 transition-all"
            />
            <span className="text-gray-400">至</span>
            <input
              type="date"
              value={endDate}
              onChange={e => onDateChange(startDate, e.target.value)}
              className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#2D5A27] focus:ring-2 focus:ring-[#2D5A27]/20 transition-all"
            />
          </div>
        </div>

        <div className="flex items-end">
          <button
            onClick={onRefresh}
            className="px-6 py-3 bg-gradient-to-r from-[#2D5A27] to-[#3F7D34] text-white rounded-xl font-medium hover:from-[#3F7D34] hover:to-[#558B2F] hover:scale-105 active:scale-95 transition-all duration-200 shadow-lg shadow-[#2D5A27]/25 flex items-center gap-2"
          >
            <RefreshCw className="w-5 h-5" />
            刷新数据
          </button>
        </div>
      </div>

      {selectedBins.length > 0 && selectedBins.length < bins.length && (
        <div className="mt-4 flex flex-wrap gap-2">
          {selectedBins.map(bin => (
            <span
              key={bin}
              className="inline-flex items-center px-3 py-1 bg-[#2D5A27]/10 text-[#2D5A27] rounded-full text-sm font-medium"
            >
              {bin}
              <button
                onClick={() => toggleBin(bin)}
                className="ml-2 hover:bg-[#2D5A27]/20 rounded-full p-0.5 transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
