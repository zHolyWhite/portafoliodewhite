<script>
  import BoxControls from "./BoxControls.svelte";
  import { onMount } from "svelte";
  import {
    discordAvatar,
    discordUserId,
    lanyard,
    useLanyard,
  } from "../lib/lanyard.js";

  const githubUsername = import.meta.env.PUBLIC_GITHUB_USERNAME?.trim();

  const statuses = {
    online: "Online",
    idle: "Idle",
    dnd: "Do not disturb",
    offline: "Offline",
  };

  const activityLabels = {
    0: "Playing",
    1: "Streaming",
    3: "Watching",
    5: "Competing in",
  };

  let github = null;
  let githubLoading = true;
  let githubError = "";

  $: discord = $lanyard.data;
  $: discordUser = discord?.discord_user;
  $: discordStatus = discord?.discord_status ?? "offline";
  $: activities =
    discord?.activities?.filter(
      (activity) => activity.type !== 4 && activity.type !== 2,
    ) ?? [];
  $: customStatus = discord?.activities?.find(
    (activity) => activity.type === 4,
  )?.state;

  onMount(() => {
    const controller = new AbortController();
    const stopLanyard = useLanyard();

    async function loadGithub() {
      if (!githubUsername) {
        githubError = "GitHub username is not configured.";
        githubLoading = false;
        return;
      }

      try {
        const response = await fetch(
          `https://api.github.com/users/${encodeURIComponent(githubUsername)}`,
          {
            signal: controller.signal,
            headers: { Accept: "application/vnd.github+json" },
          },
        );

        if (!response.ok) {
          throw new Error("GitHub profile is temporarily unavailable.");
        }

        github = await response.json();
        githubError = "";
      } catch (error) {
        if (error.name !== "AbortError") githubError = error.message;
      } finally {
        if (!controller.signal.aborted) githubLoading = false;
      }
    }

    void loadGithub();

    return () => {
      controller.abort();
      stopLanyard();
    };
  });
</script>

<aside class="profile-widgets" aria-label="Social profiles">
  <article class="profile-widget">
    <header class="widget-header">
      <span class="widget-label">Discord</span>
      <span class="widget-caption">Presence</span>
    </header>
    <BoxControls />

    {#if $lanyard.loading}
      <p class="widget-message" role="status">Loading Discord...</p>
    {:else if discord}
      <a
        class="widget-profile"
        href={`https://discord.com/users/${discordUserId}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        <div class="widget-avatar-wrapper">
          <img
            class="widget-avatar"
            src={discordAvatar(discordUser)}
            alt=""
            width="44"
            height="44"
            loading="lazy"
          />
          <span
            class="discord-status"
            data-status={discordStatus}
            aria-hidden="true"
          ></span>
        </div>

        <div class="widget-identity">
          <span class="widget-name">
            {discordUser.global_name || discordUser.username}
          </span>
          <span class="widget-detail">
            {statuses[discordStatus] ?? "Unknown"}
          </span>
        </div>

        <span class="widget-arrow" aria-hidden="true">↗</span>
      </a>

      {#if customStatus}
        <p class="widget-custom-status">{customStatus}</p>
      {/if}

      {#each activities as activity}
        <div class="widget-activity">
          <div class="activity-marker" aria-hidden="true"></div>

          <div class="widget-identity">
            <span class="activity-label">
              {activityLabels[activity.type] ?? "Activity"}
            </span>
            <span class="activity-name">{activity.name}</span>

            {#if activity.details}
              <span class="widget-detail">{activity.details}</span>
            {/if}

            {#if activity.state}
              <span class="widget-detail">{activity.state}</span>
            {/if}
          </div>
        </div>
      {/each}

      {#if activities.length === 0}
        <p class="widget-message">No public activity right now.</p>
      {/if}

      {#if $lanyard.error}
        <p class="widget-message" role="status">
          Unable to refresh presence. Showing the last update.
        </p>
      {/if}
    {:else}
      <p class="widget-message" role="status">{$lanyard.error}</p>
    {/if}
  </article>

  <article class="profile-widget">
    <header class="widget-header">
      <span class="widget-label">GitHub</span>
      <span class="widget-caption">Profile</span>
    </header>
    <BoxControls />

    {#if githubLoading}
      <p class="widget-message" role="status">Loading GitHub...</p>
    {:else if github}
      <a
        class="widget-profile"
        href={`https://github.com/${encodeURIComponent(githubUsername)}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        <img
          class="widget-avatar"
          src={github.avatar_url}
          alt=""
          width="44"
          height="44"
          loading="lazy"
        />

        <div class="widget-identity">
          <span class="widget-name">{github.name || github.login}</span>
          <span class="widget-detail">@{github.login}</span>
        </div>

        <span class="widget-arrow" aria-hidden="true">↗</span>
      </a>

      {#if github.bio}
        <p class="widget-bio">{github.bio}</p>
      {/if}

      <dl class="widget-stats">
        <div>
          <dt>Repositories</dt>
          <dd>{github.public_repos}</dd>
        </div>

        <div>
          <dt>Followers</dt>
          <dd>{github.followers}</dd>
        </div>

        <div>
          <dt>Following</dt>
          <dd>{github.following}</dd>
        </div>
      </dl>
    {:else}
      <p class="widget-message" role="status">{githubError}</p>
    {/if}
  </article>
</aside>