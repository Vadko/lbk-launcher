import { ipcMain } from 'electron';
import type {
  RequestLikeInput,
  TranslationRequestInput,
  TranslationRequestsListInput,
} from '../../shared/translation-requests-types';
import {
  fetchLikedRequestIds,
  fetchRequestStats,
  fetchTranslationRequests,
  setRequestLike,
  submitTranslationRequest,
} from '../db/translation-requests-api';

export function setupTranslationRequestsHandlers(): void {
  ipcMain.handle('requests:list', (_, input: TranslationRequestsListInput) =>
    fetchTranslationRequests(input)
  );
  ipcMain.handle('requests:stats', () => fetchRequestStats());
  ipcMain.handle('requests:liked', () => fetchLikedRequestIds());
  ipcMain.handle('requests:like', (_, input: RequestLikeInput) => setRequestLike(input));
  ipcMain.handle('requests:submit', (_, input: TranslationRequestInput) =>
    submitTranslationRequest(input)
  );
}
