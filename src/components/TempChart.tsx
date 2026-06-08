import { useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import type { DailyAvgDiff } from '../types';
import { getBinColor } from '../utils/format';
import { TrendingUp } from 'lucide-react';

interface TempChartProps {
  dailyAvgDiffs: DailyAvgDiff[];
  selectedBins: string[];
}

export default function TempChart({ dailyAvgDiffs, selectedBins }: TempChartProps) {
  const option = useMemo(() => {
    const binNumbers = selectedBins.length > 0
      ? selectedBins
      : [...new Set(dailyAvgDiffs.map(d => d.binNumber))].sort();

    const dates = [...new Set(dailyAvgDiffs.map(d => d.recordDate))].sort();

    const series = binNumbers.map(binNumber => {
      const binData = dailyAvgDiffs.filter(d => d.binNumber === binNumber);
      const data = dates.map(date => {
        const record = binData.find(d => d.recordDate === date);
        return record ? record.avgDiff : null;
      });

      return {
        name: binNumber,
        type: 'line',
        data,
        smooth: true,
        symbol: 'circle',
        symbolSize: 8,
        lineStyle: {
          width: 3,
          color: getBinColor(binNumber),
        },
        itemStyle: {
          color: getBinColor(binNumber),
          borderWidth: 2,
          borderColor: '#fff',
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
        formatter: (params: any) => {
          let html = `<div style="font-weight: 600; margin-bottom: 8px; color: #1f2937;">${params[0].axisValue}</div>`;
          params.forEach((p: any) => {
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
        },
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
      series: series.map(s => ({
        ...s,
        markLine: s.name === binNumbers[0] ? {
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
      })),
    };
  }, [dailyAvgDiffs, selectedBins]);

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
          虚线为阈值线（温差 &lt; 5℃ 需关注）
        </div>
      </div>
      <ReactECharts
        option={option}
        style={{ height: '420px', width: '100%' }}
        opts={{ renderer: 'canvas' }}
      />
    </div>
  );
}
