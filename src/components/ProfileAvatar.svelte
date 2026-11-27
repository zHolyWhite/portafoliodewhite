<script>
  import { onMount } from "svelte";
  import { discordAvatar, lanyard, useLanyard } from "../lib/lanyard.js";

  let imageFailed = false;

  $: avatar = discordAvatar($lanyard.data?.discord_user, 512);

  onMount(() => useLanyard());
</script>

{#if $lanyard.loading}
  <div
    class="profile-avatar profile-avatar--empty"
    role="status"
    aria-label="Cargando avatar de Discord"
  >
    …
  </div>
{:else if imageFailed || !avatar}
  <div
    class="profile-avatar profile-avatar--empty"
    aria-label="Avatar no disponible"
  >
    z
  </div>
{:else}
  <img
    class="profile-avatar"
    src={avatar}
    alt="Avatar de Discord de zHolyWhite"
    width="240"
    height="240"
    decoding="async"
    on:error={() => (imageFailed = true)}
  />
{/if}
