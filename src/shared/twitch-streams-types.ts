interface TwitchStreamGame {
  id: string;
  name: string;
  thumbnailPath: string | null;
  updatedAt: string | null;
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
  streams: TwitchStream[];
}

export interface TwitchStreamsAPI {
  // null reads the streams of every game
  fetchTwitchStreams: (gameId: string | null) => Promise<TwitchStreams | null>;
}
