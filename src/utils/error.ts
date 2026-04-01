import axios from 'axios';

import type { ApiErrorResponse } from '../types';

export const getErrorMessage = (error: unknown) => {
  if (axios.isAxiosError(error)) {
    const payload = error.response?.data;

    if (typeof payload === 'string' && payload.trim()) {
      return payload.trim();
    }

    if (payload && typeof payload === 'object') {
      const record = payload as ApiErrorResponse & Record<string, unknown>;

      if (typeof record.message === 'string' && record.message.trim()) {
        return record.message.trim();
      }

      if (typeof record.error === 'string' && record.error.trim()) {
        return record.error.trim();
      }
    }

    return error.message || error.response?.statusText || 'Request failed.';
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'Something went wrong. Please try again.';
};
