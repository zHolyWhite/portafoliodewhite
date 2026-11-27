<script>
  import { onMount } from "svelte";

  const discordUserId = import.meta.env.PUBLIC_DISCORD_USER_ID?.trim();
  const websocketUrl = "wss://api.lanyard.rest/socket";

  let spotify = null;
  let loading = true;
  let error = "";
  let now = Date.now();

  $: isPlaying = Boolean(
    spotify &&
      spotify.timestamps?.start &&
      spotify.timestamps?.end &&
      now >= spotify.timestamps.start &&
      now <= spotify.timestamps.end,
  );

  $: progress = getProgress(spotify, now);
  $: elapsed = formatTime(progress * getDuration(spotify));
  $: duration = formatTime(getDuration(spotify));

  function getDuration(track) {
    if (!track?.timestamps?.start || !track?.timestamps?.end) return 0;
    return track.timestamps.end - track.timestamps.start;
  }

  function getProgress(track, currentTime) {
    const duration = getDuration(track);
    if (!duration) return 0;
    return Math.min(
      Math.max((currentTime - track.timestamps.start) / duration, 0),
      1,
    );
  }

  function formatTime(milliseconds) {
    const totalSeconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = String(totalSeconds % 60).padStart(2, "0");
    return `${minutes}:${seconds}`;
  }

  onMount(() => {
    let socket;
    let heartbeatInterval;
    let clockInterval;
    let disposed = false;
    let reconnectTimer;

    function clearReconnect() {
      if (reconnectTimer) {
        window.clearTimeout(reconnectTimer);
        reconnectTimer = undefined;
      }
    }

    function connect() {
      clearReconnect();
      socket = new WebSocket(websocketUrl);

      socket.onopen = () => {
        if (!disposed) {
          error = "";
        }
      };

      socket.onmessage = (event) => {
        const message = JSON.parse(event.data);

        if (message.op === 1) {
          socket.send(
            JSON.stringify({
              op: 2,
              d: {
                subscribe_to_id: discordUserId,
              },
            }),
          );

          if (message.d.heartbeat_interval) {
            window.clearInterval(heartbeatInterval);
            heartbeatInterval = window.setInterval(() => {
              if (socket.readyState === WebSocket.OPEN) {
                socket.send(JSON.stringify({ op: 3 }));
              }
            }, message.d.heartbeat_interval);
          }
        }

        if (message.op === 0 && message.t === "INIT_STATE") {
          const data = message.d[discordUserId];
          applyPresence(data);
        }

        if (message.op === 0 && message.t === "PRESENCE_UPDATE") {
          applyPresence(message.d);
        }
      };

      socket.onclose = () => {
        if (disposed) return;

        window.clearInterval(heartbeatInterval);
        reconnectTimer = window.setTimeout(connect, 3000);
      };

      socket.onerror = () => {
        if (!disposed) {
          error = "Spotify presence is temporarily unavailable.";
        }
      };
    }

    function applyPresence(data) {
      if (!data) {
        error = "Spotify presence is unavailable. Join the Lanyard server.";
        loading = false;
        return;
      }

      spotify = data.listening_to_spotify ? data.spotify : null;
      error = "";
      loading = false;
    }

    if (!discordUserId || !/^\d+$/.test(discordUserId)) {
      error = "A valid Discord user ID is required.";
      loading = false;
      return;
    }

    connect();

    clockInterval = window.setInterval(() => {
      now = Date.now();
    }, 1000);

    return () => {
      disposed = true;
      clearReconnect();
      window.clearInterval(heartbeatInterval);
      window.clearInterval(clockInterval);

      if (socket) {
        socket.onclose = null;
        socket.onerror = null;
        socket.close();
      }
    };
  });
</script>

<article class="profile-widget spotify-widget">
  <header class="widget-header">
    <span class="widget-label">Spotify</span>
    <span class="widget-caption">Now playing</span>
  </header>

  {#if loading}
    <p class="widget-message" role="status">Loading Spotify...</p>
  {:else if spotify}
    <a
      class="spotify-track"
      href={`https://open.spotify.com/track/${spotify.track_id}`}
      target="_blank"
      rel="noopener noreferrer"
    >
      <img
        class="spotify-cover"
        src={spotify.album_art_url}
        alt=""
        width="56"
        height="56"
        loading="lazy"
      />

      <div class="widget-identity">
        <span class="activity-label">
          {isPlaying ? "Listening to Spotify" : "Paused"}
        </span>
        <span class="activity-name">{spotify.song}</span>
        <span class="widget-detail">{spotify.artist}</span>
        <span class="widget-detail">{spotify.album}</span>
      </div>
    </a>

    <div class="spotify-progress">
      <span>{elapsed}</span>
      <div
        class="spotify-progress-track"
        role="progressbar"
        aria-label="Song progress"
        aria-valuemin="0"
        aria-valuemax="100"
        aria-valuenow={Math.round(progress * 100)}
      >
        <div class="spotify-progress-bar" style={`width: ${progress * 100}%`}></div>
      </div>
      <span>{duration}</span>
    </div>
  {:else if error}
    <p class="widget-message" role="status">{error}</p>
  {:else}
    <p class="widget-message">Not listening to Spotify right now.</p>
  {/if}
</article>