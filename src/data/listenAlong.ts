export interface ListenAlongTrack {
  spotifyTrackId: string;
  audioUrl: string;
  offsetSeconds: number;
}

export const listenAlongConfig = {
  driftToleranceSeconds: 2,
  volume: 0.4,
};

export const listenAlongTracks: ListenAlongTrack[] = [];