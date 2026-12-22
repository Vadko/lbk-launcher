export type SaveSnowmanImageResult =
  | { success: true }
  | { success: false; canceled: true }
  | { success: false; error: string };

export interface SnowmanAPI {
  saveSnowmanImage: (png: Uint8Array) => Promise<SaveSnowmanImageResult>;
}
