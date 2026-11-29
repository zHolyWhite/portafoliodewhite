<script>
  import { onMount } from "svelte";
  import { fetchLinks, linkHost } from "../lib/content.js";

  let links = [];
  let state = "loading";

  onMount(async () => {
    try {
      links = await fetchLinks();
      state = "ready";
    } catch {
      state = "error";
    }
  });
</script>

{#if state === "loading"}
  <p class="content-empty" role="status">Cargando links...</p>
{:else if state === "error"}
  <p class="content-empty">No se pudieron cargar los links :(</p>
{:else if !links.length}
  <p class="content-empty">Todavía no hay links por aquí.</p>
{:else}
  <ul class="link-list">
    {#each links as link, index (link.id)}
      <li style={`--delay: ${Math.min(index, 10) * 50}ms`}>
        <a class="link-pill" href={link.url} target="_blank" rel="noopener noreferrer">
          {#if link.image_url}
            <img class="link-image" src={link.image_url} alt="" loading="lazy" decoding="async" />
          {:else}
            <span class="link-icon" aria-hidden="true">{link.icon || "🔗"}</span>
          {/if}
          <span class="link-text">
            <strong>{link.title}</strong>
            <small>{link.description || linkHost(link.url)}</small>
          </span>
          <span class="link-arrow" aria-hidden="true">↗</span>
        </a>
      </li>
    {/each}
  </ul>
{/if}
