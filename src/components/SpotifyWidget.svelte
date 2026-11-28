<script>
  import BoxControls from "./BoxControls.svelte";
  import { onMount } from "svelte";
  import { lanyard, useLanyard } from "../lib/lanyard.js";

  let now = Date.now();

  $: spotify = $lanyard.data?.listening_to_spotify ? $lanyard.data.spotify : null;
  $: loading = $lanyard.loading;
  $: error = $lanyard.data ? "" : $lanyard.error;

  $: isPlaying = Boolean(
    spotify?.timestamps?.start &&
      spotify?.timestamps?.end &&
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
    const total = getDuration(track);
    if (!total) return 0;
    return Math.min(Math.max((currentTime - track.timestamps.start) / total, 0), 1);
  }

  function formatTime(milliseconds) {
    const totalSeconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = String(totalSeconds % 60).padStart(2, "0");
    return `${minutes}:${seconds}`;
  }

  onMount(() => {
    const stopLanyard = useLanyard();
    const clock = window.setInterval(() => {
      now = Date.now();
    }, 1000);

    return () => {
      window.clearInterval(clock);
      stopLanyard();
    };
  });
</script>

<article class="profile-widget spotify-widget">
  <header class="widget-header">
    <span class="widget-label">Spotify</span>
    <span class="widget-caption">Now playing</span>
  </header>
  <BoxControls />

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