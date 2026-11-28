import {
  listenAlongConfig,
  listenAlongTracks,
} from "../data/listenAlong";

export interface SpotifyPresence {
  track_id: string;
  timestamps: {
    start: number;
    end: number;
  };
}

export type ListenAlongStatus =
  | "disabled"
  | "idle"
  | "unavailable"
  | "loading"
  | "playing"
  | "blocked"
  | "error";

export interface ListenAlongState {
  status: ListenAlongStatus;
  trackId: string | null;
}

export function createListenAlong(
  audio: HTMLAudioElement,
  onState: (state: ListenAlongState) => void,
) {
  const catalog = new Map(
    listenAlongTracks.map((track) => [track.spotifyTrackId, track]),
  );

  let enabled = false;
  let disposed = false;
  let presence: SpotifyPresence | null = null;
  let activeTrackId: string | null = null;
  let revision = 0;

  audio.loop = false;
  audio.volume = listenAlongConfig.volume;

  function publish(status: ListenAlongStatus) {
    if (disposed) return;

    onState({
      status,
      trackId: activeTrackId,
    });
  }

  function stop(status: ListenAlongStatus) {
    revision += 1;
    activeTrackId = null;
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    publish(status);
  }

  function getTargetSeconds() {
    if (!presence) return null;

    const track = catalog.get(presence.track_id);

    if (!track) return null;

    const now = Date.now();

    if (
      now < presence.timestamps.start ||
      now >= presence.timestamps.end
    ) {
      return null;
    }

    return Math.max(
      0,
      (now - presence.timestamps.start) / 1000 +
        track.offsetSeconds,
    );
  }

  function seekToPresence(force = false) {
    if (audio.readyState < 1) return false;

    const target = getTargetSeconds();

    if (target === null) return false;

    if (
      Number.isFinite(audio.duration) &&
      target >= audio.duration
    ) {
      return false;
    }

    if (
      force ||
      Math.abs(audio.currentTime - target) >
        listenAlongConfig.driftToleranceSeconds
    ) {
      audio.currentTime = target;
    }

    return true;
  }

  async function play() {
    if (!enabled || disposed || !activeTrackId) return;

    if (!seekToPresence(true)) {
      publish("unavailable");
      return;
    }

    const currentRevision = revision;

    try {
      await audio.play();

      if (disposed || currentRevision !== revision) return;

      publish("playing");
    } catch (error) {
      if (disposed || currentRevision !== revision) return;

      publish(
        error instanceof DOMException &&
          error.name === "NotAllowedError"
          ? "blocked"
          : "error",
      );
    }
  }

  function synchronize() {
    if (!enabled || disposed) return;

    if (!presence) {
      stop("idle");
      return;
    }

    const track = catalog.get(presence.track_id);

    if (!track) {
      stop("unavailable");
      return;
    }

    if (getTargetSeconds() === null) {
      stop("idle");
      return;
    }

    if (activeTrackId !== track.spotifyTrackId) {
      revision += 1;
      audio.pause();
      activeTrackId = track.spotifyTrackId;
      audio.src = track.audioUrl;
      audio.load();
      publish("loading");
      return;
    }

    if (audio.readyState < 1) return;

    if (!seekToPresence()) {
      audio.pause();
      publish("unavailable");
      return;
    }

    if (!audio.paused) {
      publish("playing");
    }
  }

  function handleMetadata() {
    void play();
  }

  function handleError() {
    if (enabled && activeTrackId) {
      publish("error");
    }
  }

  function handleEnded() {
    if (enabled && activeTrackId) {
      publish("idle");
    }
  }

  audio.addEventListener("loadedmetadata", handleMetadata);
  audio.addEventListener("error", handleError);
  audio.addEventListener("ended", handleEnded);

  const interval = window.setInterval(synchronize, 1000);

  return {
    update(nextPresence: SpotifyPresence | null) {
      if (disposed) return;

      presence = nextPresence;
      synchronize();
    },

    enable() {
      if (disposed) return;

      enabled = true;
      synchronize();

      if (audio.readyState >= 1 && audio.paused) {
        void play();
      }
    },

    disable() {
      if (disposed) return;

      enabled = false;
      stop("disabled");
    },

    retry() {
      if (enabled && !disposed) {
        void play();
      }
    },

    setVolume(value: number) {
      if (!Number.isFinite(value)) return;

      audio.volume = Math.min(1, Math.max(0, value));
    },

    destroy() {
      if (disposed) return;

      disposed = true;
      revision += 1;
      window.clearInterval(interval);
      audio.removeEventListener("loadedmetadata", handleMetadata);
      audio.removeEventListener("error", handleError);
      audio.removeEventListener("ended", handleEnded);
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    },
  };
}