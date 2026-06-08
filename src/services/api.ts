import axios from 'axios';
import type { CompostBin, AnalysisResult, ApiResponse, ImportResult } from '../types';

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
});

export const binsApi = {
  getAll: (): Promise<ApiResponse<CompostBin[]>> =>
    api.get('/bins').then(res => res.data),

  confirmTurn: (binId: string, turnDate: string): Promise<ApiResponse<CompostBin>> =>
    api.post(`/bins/${binId}/turn`, { turnDate }).then(res => res.data),
};

export const analysisApi = {
  getAnalysis: (params?: {
    binNumbers?: string[];
    startDate?: string;
    endDate?: string;
  }): Promise<ApiResponse<AnalysisResult>> => {
    const queryParams = new URLSearchParams();
    if (params?.binNumbers?.length) {
      queryParams.append('binNumbers', params.binNumbers.join(','));
    }
    if (params?.startDate) {
      queryParams.append('startDate', params.startDate);
    }
    if (params?.endDate) {
      queryParams.append('endDate', params.endDate);
    }
    return api.get(`/analysis?${queryParams.toString()}`).then(res => res.data);
  },
};

export const temperaturesApi = {
  importCsv: (file: File): Promise<ApiResponse<ImportResult>> => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/temperatures/import', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }).then(res => res.data);
  },
};
