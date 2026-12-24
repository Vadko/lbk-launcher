interface TwitchStreamGame {
  id: string;
  name: string;
  // True when any visible translation of the game is
  isAdult: boolean;
  // True when no visible translation of the game is by people
  isAiOnly: boolean;
}

export interface TwitchStream {
  streamId: string;
  userLogin: string;
  userName: string;
  title: string;
  tags: string[];
  thumbnailUrl: string;
  viewerCount: number;
  verified: boolean;
  // Only the translations visible in this catalog
  gameIds: string[];
  game: TwitchStreamGame;
}

export interface TwitchStreams {
  fetchedAt: string | null;
  // In the server's order: verified streamers first, then by viewers
  streams: TwitchStream[];
}

export interface TwitchStreamsAPI {
  fetchTwitchStreams: () => Promise<TwitchStreams | null>;
}
