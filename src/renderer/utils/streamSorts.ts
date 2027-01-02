export const STREAM_SORTS = ['random', 'viewers'] as const;

export type StreamSort = (typeof STREAM_SORTS)[number];
