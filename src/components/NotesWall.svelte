<script>
  import { onMount, tick } from "svelte";
  import { fetchNotes, formatDate } from "../lib/notes.js";

  const PAGE = 24;

  let notes = [];
  let loading = true;
  let loadingMore = false;
  let hasMore = false;
  let error = "";
  let highlight = "";

  let viewer;
  let viewerNote = null;

  async function loadMore() {
    if (loadingMore || !hasMore) return;
    loadingMore = true;

    try {
      const next = await fetchNotes({ limit: PAGE, before: notes.at(-1)?.created_at });
      notes = [...notes, ...next];
      hasMore = next.length === PAGE;
    } catch {
      error = "No se pudieron cargar más notas.";
    } finally {
      loadingMore = false;
    }
  }

  async function focusFromHash() {
    const match = window.location.hash.match(/^#nota-([0-9a-f-]{36})$/i);
    if (!match) return;

    highlight = match[1];
    await tick();

    const target = document.getElementById(`nota-${highlight}`);
    target?.scrollIntoView({ behavior: "smooth", block: "center" });
    target?.focus({ preventScroll: true });
  }

  async function openImage(note) {
    viewerNote = note;
    await tick();
    viewer?.showModal();
  }

  function backdrop(node) {
    const onClick = (event) => {
      if (event.target === node) node.close();
    };
    node.addEventListener("click", onClick);
    return { destroy: () => node.removeEventListener("click", onClick) };
  }

  onMount(() => {
    let disposed = false;

    fetchNotes({ limit: PAGE })
      .then(async (data) => {
        if (disposed) return;
        notes = data;
        hasMore = data.length === PAGE;
        loading = false;
        await focusFromHash();
      })
      .catch(() => {
        if (disposed) return;
        error = "No se pudieron cargar las notas.";
        loading = false;
      });

    const onHash = () => void focusFromHash();
    window.addEventListener("hashchange", onHash);

    return () => {
      disposed = true;
      window.removeEventListener("hashchange", onHash);
    };
  });
</script>

{#if loading}
  <p class="community-message" role="status">Cargando notas...</p>
{:else if error && !notes.length}
  <p class="community-message" role="status">{error}</p>
{:else if !notes.length}
  <p class="community-message">Todavía no hay notas. <a href="/#guestbook-title">¡Deja la primera!</a></p>
{:else}
  <ul class="notes-wall">
    {#each notes as note, i (note.id)}
      <li
        id={`nota-${note.id}`}
        class="wall-note"
        style={`--tilt: ${((i * 37) % 5) - 2}deg`}
        data-new={note.id === highlight || undefined}
        tabindex="-1"
      >
        {#if note.id === highlight}
          <span class="wall-note-badge">Última nota</span>
        {/if}

        {#if note.image_url}
          <button class="wall-note-image" type="button" on:click={() => openImage(note)} aria-label={`Ver imagen de ${note.name}`}>
            <img src={note.image_url} alt="" loading="lazy" decoding="async" />
          </button>
        {/if}

        <p class="wall-note-message">{note.message}</p>

        <footer class="wall-note-footer">
          <span class="guestbook-author">{note.name}</span>
          <time datetime={note.created_at}>{formatDate(note.created_at)}</time>
        </footer>
      </li>
    {/each}
  </ul>

  {#if hasMore}
    <div class="notes-more">
      <button class="guestbook-submit" type="button" on:click={loadMore} disabled={loadingMore}>
        {loadingMore ? "Cargando..." : "Cargar más"}
      </button>
    </div>
  {/if}

  {#if error}
    <p class="community-message" role="alert">{error}</p>
  {/if}
{/if}

<dialog
  bind:this={viewer}
  class="project-viewer"
  aria-label={viewerNote ? `Imagen de ${viewerNote.name}` : "Imagen"}
  on:close={() => (viewerNote = null)}
  use:backdrop
>
  {#if viewerNote}
    <div class="project-viewer-bar">
      <span class="project-viewer-title">{viewerNote.name}</span>
      <button class="project-viewer-close" type="button" aria-label="Cerrar" on:click={() => viewer.close()}>✕</button>
    </div>
    <div class="project-viewer-stage notes-viewer-stage">
      <img src={viewerNote.image_url} alt={`Imagen de ${viewerNote.name}`} />
    </div>
  {/if}
</dialog>
