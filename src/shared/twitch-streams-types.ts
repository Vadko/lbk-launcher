interface TwitchStreamGame {
  id: string;
  name: string;
  // True when any visible translation of the game is
  isAdult: boolean;
}

export interface TwitchStream {
  streamId: string;
  userLogin: string;
  userName: string;
  title: string;
  language: string;
  tags: string[];
  thumbnailUrl: string;
  viewerCount: number;
  startedAt: string;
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
  // null reads the streams of every game
  fetchTwitchStreams: (
    gameId: string | null,
    skipAiTranslations: boolean
  ) => Promise<TwitchStreams | null>;
}
