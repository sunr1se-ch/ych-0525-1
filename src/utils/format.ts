import dayjs from 'dayjs';

export function formatDate(date: string | Date, format: string = 'YYYY-MM-DD'): string {
  return dayjs(date).format(format);
}

export function formatDateCN(date: string | Date): string {
  return dayjs(date).format('YYYY年MM月DD日');
}

export function getDateRange(days: number = 30): { startDate: string; endDate: string } {
  const endDate = dayjs().format('YYYY-MM-DD');
  const startDate = dayjs().subtract(days, 'day').format('YYYY-MM-DD');
  return { startDate, endDate };
}

export function getToday(): string {
  return dayjs().format('YYYY-MM-DD');
}

export const BIN_COLORS: Record<string, string> = {
  'A-01': '#2D5A27',
  'A-02': '#7CB342',
  'B-01': '#8D6E63',
  'B-02': '#689F38',
  'C-01': '#558B2F',
};

export function getBinColor(binNumber: string): string {
  return BIN_COLORS[binNumber] || '#666666';
}
