import type { TranslationRequestsAPI } from '../shared/translation-requests-types';
import { invoke } from './ipc';

export const translationRequestsAPI: TranslationRequestsAPI = {
  fetchTranslationRequests: invoke('requests:list'),
  fetchRequestStats: invoke('requests:stats'),
  fetchLikedRequestIds: invoke('requests:liked'),
  setRequestLike: invoke('requests:like'),
  submitTranslationRequest: invoke('requests:submit'),
};
