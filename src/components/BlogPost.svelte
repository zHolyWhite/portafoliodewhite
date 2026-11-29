<script>
  import { onMount } from "svelte";
  import { currentSlug, fetchPost, postDate, renderMarkdown } from "../lib/content.js";

  let post = null;
  let html = "";
  let state = "loading";

  onMount(async () => {
    const slug = currentSlug();
    if (!slug) {
      state = "missing";
      return;
    }

    try {
      post = await fetchPost(slug);
      if (!post) {
        state = "missing";
        return;
      }

      html = renderMarkdown(post.content);
      document.title = `${post.title} | Blog de White`;
      state = "ready";
    } catch {
      state = "error";
    }
  });
</script>

{#if state === "loading"}
  <p class="content-empty" role="status">Cargando post...</p>
{:else if state === "missing"}
  <p class="content-empty">Ese post no existe o ya no está publicado.</p>
{:else if state === "error"}
  <p class="content-empty">No se pudo cargar el post :(</p>
{:else}
  <article class="post">
    <header class="post-head">
      <time class="blog-date" datetime={post.published_at}>{postDate(post.published_at)}</time>
      <h1 class="post-title">{post.title}</h1>
      {#if post.tags?.length}
        <div class="blog-card-tags">
          {#each post.tags as name}<span>#{name}</span>{/each}
        </div>
      {/if}
    </header>

    {#if post.cover_url}
      <img class="post-cover" src={post.cover_url} alt="" />
    {/if}

    <div class="post-body">{@html html}</div>
  </article>
{/if}
