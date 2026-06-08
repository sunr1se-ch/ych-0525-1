import { useMemo, useRef, useEffect } from 'react';
import ReactECharts from 'echarts-for-react';
import type { EChartsOption, TooltipFormatterCallback } from 'echarts';
import type { DailyAvgDiff, LowDiffRange, DataPointDetail } from '../types';
import { getBinColor } from '../utils/format';
import { TrendingUp } from 'lucide-react';

interface TempChartProps {
  dailyAvgDiffs: DailyAvgDiff[];
  selectedBins: string[];
  focusBin?: string | null;
  lowDiffRange?: LowDiffRange | null;
  isBrushing?: boolean;
  onBrushStart?: () => void;
  onBrushEnd?: (startDate: string, endDate: string) => void;
  onDataPointClick?: (detail: DataPointDetail) => void;
}

export default function TempChart({
  dailyAvgDiffs,
  selectedBins,
  focusBin,
  lowDiffRange,
  isBrushing,
  onBrushStart,
  onBrushEnd,
  onDataPointClick,
}: TempChartProps) {
  const chartRef = useRef<ReactECharts>(null);

  const displayBins = useMemo(() => {
    if (isBrushing && selectedBins.length > 0) {
      return selectedBins;
    }
    return selectedBins.length > 0
      ? selectedBins
      : [...new Set(dailyAvgDiffs.map(d => d.binNumber))].sort();
  }, [dailyAvgDiffs, selectedBins, isBrushing]);

  const option = useMemo((): EChartsOption => {
    const dates = [...new Set(dailyAvgDiffs.map(d => d.recordDate))].sort();

    const series = displayBins.map(binNumber => {
      const binData = dailyAvgDiffs.filter(d => d.binNumber === binNumber);
      const data = dates.map(date => {
        const record = binData.find(d => d.recordDate === date);
        return record ? record.avgDiff : null;
      });

      const isFocus = focusBin === binNumber;
      const opacity = focusBin ? (isFocus ? 1 : 0.2) : 1;

      return {
        name: binNumber,
        type: 'line',
        data,
        smooth: true,
        symbol: 'circle',
        symbolSize: isFocus ? 12 : 8,
        lineStyle: {
          width: isFocus ? 4 : 3,
          color: getBinColor(binNumber),
          opacity,
        },
        itemStyle: {
          color: getBinColor(binNumber),
          borderWidth: 2,
          borderColor: '#fff',
          opacity,
        },
        emphasis: {
          focus: 'series',
          itemStyle: {
            scale: true,
            shadowBlur: 10,
            shadowColor: getBinColor(binNumber),
          },
        },
      };
    });

    const markArea = focusBin && lowDiffRange ? {
      silent: true,
      itemStyle: {
        color: 'rgba(239, 68, 68, 0.15)',
      },
      data: [
        [
          {
            xAxis: lowDiffRange.startDate,
            itemStyle: {
              color: 'rgba(239, 68, 68, 0.15)',
            },
          },
          {
            xAxis: lowDiffRange.endDate,
          },
        ],
      ],
    } : undefined;

    return {
      backgroundColor: 'transparent',
      title: {
        text: '堆心与表层温差日均值趋势',
        left: 'center',
        top: 20,
        textStyle: {
          fontSize: 18,
          fontWeight: 600,
          color: '#1f2937',
          fontFamily: '"Noto Serif SC", serif',
        },
      },
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(255, 255, 255, 0.98)',
        borderColor: '#e5e7eb',
        borderWidth: 1,
        padding: [12, 16],
        textStyle: {
          color: '#374151',
        },
        formatter: ((params: unknown) => {
          const paramArray = params as Array<{
            axisValue: string;
            value: number | null;
            color: string;
            seriesName: string;
          }>;
          let html = `<div style="font-weight: 600; margin-bottom: 8px; color: #1f2937;">${paramArray[0].axisValue}</div>`;
          paramArray.forEach((p) => {
            if (p.value !== null && p.value !== undefined) {
              const color = p.color;
              html += `
                <div style="display: flex; align-items: center; margin: 6px 0;">
                  <span style="display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: ${color}; margin-right: 8px;"></span>
                  <span style="flex: 1;">${p.seriesName}</span>
                  <span style="font-weight: 600; color: ${color}; margin-left: 12px;">${p.value}℃</span>
                </div>
              `;
            }
          });
          return html;
        }) as TooltipFormatterCallback,
      },
      legend: {
        top: 60,
        type: 'scroll',
        itemWidth: 20,
        itemHeight: 10,
        itemGap: 24,
        textStyle: {
          color: '#6b7280',
          fontSize: 13,
        },
      },
      brush: {
        toolbox: ['lineX'],
        xAxisIndex: 0,
        brushStyle: {
          borderWidth: 1,
          color: 'rgba(45, 90, 39, 0.2)',
          borderColor: '#2D5A27',
        },
        throttleType: 'fixRate',
        throttleDelay: 300,
      },
      grid: {
        left: '5%',
        right: '5%',
        top: 120,
        bottom: '8%',
        containLabel: true,
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: dates,
        axisLine: {
          lineStyle: {
            color: '#e5e7eb',
          },
        },
        axisLabel: {
          color: '#6b7280',
          fontSize: 12,
          rotate: dates.length > 20 ? 45 : 0,
        },
        axisTick: {
          show: false,
        },
      },
      yAxis: {
        type: 'value',
        name: '温差 (℃)',
        nameTextStyle: {
          color: '#6b7280',
          fontSize: 12,
          padding: [0, 40, 0, 0],
        },
        axisLine: {
          show: false,
        },
        axisTick: {
          show: false,
        },
        axisLabel: {
          color: '#6b7280',
          fontSize: 12,
          formatter: '{value}℃',
        },
        splitLine: {
          lineStyle: {
            color: '#f3f4f6',
            type: 'dashed',
          },
        },
      },
      series: series.map((s, idx) => ({
        ...s,
        markLine: idx === 0 ? {
          silent: true,
          symbol: 'none',
          lineStyle: {
            color: '#ef4444',
            type: 'dashed',
            width: 2,
          },
          label: {
            formatter: '阈值 5℃',
            color: '#ef4444',
            fontSize: 12,
          },
          data: [
            {
              yAxis: 5,
            },
          ],
        } : undefined,
        markArea: s.name === focusBin ? markArea : undefined,
      })),
    };
  }, [dailyAvgDiffs, displayBins, focusBin, lowDiffRange]);

  useEffect(() => {
    const chartInstance = chartRef.current?.getEchartsInstance();
    if (!chartInstance) return;

    const handleBrushStart = () => {
      onBrushStart?.();
    };

    const handleBrushEnd = (params: unknown) => {
      const brushParams = params as {
        batch?: Array<{
          areas?: Array<{
            coordRange?: number[];
          }>;
        }>;
      };
      if (brushParams.batch && brushParams.batch[0]?.areas?.[0]) {
        const area = brushParams.batch[0].areas[0];
        const coordRange = area.coordRange;
        if (coordRange && coordRange.length >= 2) {
          const dates = [...new Set(dailyAvgDiffs.map(d => d.recordDate))].sort();
          const startIndex = Math.floor(coordRange[0]);
          const endIndex = Math.ceil(coordRange[1]);
          const startDate = dates[Math.max(0, startIndex)];
          const endDate = dates[Math.min(dates.length - 1, endIndex)];
          if (startDate && endDate) {
            onBrushEnd?.(startDate, endDate);
          }
        }
      }
      chartInstance.dispatchAction({
        type: 'brush',
        command: 'clear',
        areas: [],
      });
    };

    const handleClick = (params: unknown) => {
      const clickParams = params as {
        componentType?: string;
        seriesName?: string;
        name?: string;
      };
      if (clickParams.componentType === 'series') {
        const record = dailyAvgDiffs.find(
          d => d.binNumber === clickParams.seriesName && d.recordDate === clickParams.name
        );
        if (record) {
          onDataPointClick?.({
            binNumber: record.binNumber,
            recordDate: record.recordDate,
            avgDiff: record.avgDiff,
            avgCoreTemp: record.avgCoreTemp,
            avgSurfaceTemp: record.avgSurfaceTemp,
            inLowDiffRange: false,
          });
        }
      }
    };

    chartInstance.on('brushStart', handleBrushStart);
    chartInstance.on('brushEnd', handleBrushEnd);
    chartInstance.on('click', handleClick);

    return () => {
      chartInstance.off('brushStart', handleBrushStart);
      chartInstance.off('brushEnd', handleBrushEnd);
      chartInstance.off('click', handleClick);
    };
  }, [dailyAvgDiffs, onBrushStart, onBrushEnd, onDataPointClick]);

  useEffect(() => {
    const chartInstance = chartRef.current?.getEchartsInstance();
    if (chartInstance && focusBin) {
      chartInstance.dispatchAction({
        type: 'highlight',
        seriesName: focusBin,
      });
    }
    return () => {
      if (chartInstance) {
        chartInstance.dispatchAction({
          type: 'downplay',
        });
      }
    };
  }, [focusBin]);

  return (
    <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100" style={{ animation: 'fadeInUp 0.6s ease-out 200ms both' }}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-[#2D5A27]" />
          <h3 className="text-lg font-semibold text-gray-800" style={{ fontFamily: '"Noto Serif SC", serif' }}>
            温差趋势分析
          </h3>
        </div>
        <div className="text-sm text-gray-500">
          虚线为阈值线（温差 {'<'} 5℃ 需关注）
          {isBrushing && <span className="ml-2 text-[#2D5A27]">· 正在框选日期</span>}
        </div>
      </div>
      <ReactECharts
        ref={chartRef}
        option={option}
        style={{ height: '420px', width: '100%' }}
        opts={{ renderer: 'canvas' }}
      />
      {focusBin && (
        <div className="mt-4 p-3 bg-[#2D5A27]/5 border border-[#2D5A27]/20 rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: getBinColor(focusBin) }}
            />
            <span className="text-sm text-gray-700">
              焦点箱：<strong className="text-[#2D5A27]">{focusBin}</strong>
            </span>
            {lowDiffRange && (
              <span className="text-sm text-red-600 ml-4">
                连续低温差段：{lowDiffRange.startDate} 至 {lowDiffRange.endDate}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
