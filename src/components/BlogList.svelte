<script>
  import { onMount } from "svelte";
  import { fetchPosts, postDate, postHref } from "../lib/content.js";

  let posts = [];
  let state = "loading";
  let tag = "";

  $: tags = [...new Set(posts.flatMap((post) => post.tags ?? []))].sort();
  $: shown = tag ? posts.filter((post) => post.tags?.includes(tag)) : posts;

  onMount(async () => {
    try {
      posts = await fetchPosts();
      state = "ready";
    } catch {
      state = "error";
    }
  });
</script>

{#if state === "loading"}
  <p class="content-empty" role="status">Cargando posts...</p>
{:else if state === "error"}
  <p class="content-empty">No se pudieron cargar los posts :(</p>
{:else if !posts.length}
  <p class="content-empty">Todavía no hay posts. Pronto escribo algo.</p>
{:else}
  {#if tags.length}
    <div class="blog-tags" role="group" aria-label="Filtrar por tag">
      <button class="blog-tag" type="button" aria-pressed={!tag} on:click={() => (tag = "")}>todos</button>
      {#each tags as name}
        <button class="blog-tag" type="button" aria-pressed={tag === name} on:click={() => (tag = tag === name ? "" : name)}>
          #{name}
        </button>
      {/each}
    </div>
  {/if}

  <ul class="blog-list">
    {#each shown as post, index (post.id)}
      <li class="blog-card" style={`--delay: ${Math.min(index, 8) * 60}ms`}>
        <a class="blog-card-link" href={postHref(post.slug)}>
          {#if post.cover_url}
            <img class="blog-card-cover" src={post.cover_url} alt="" loading="lazy" decoding="async" />
          {/if}

          <div class="blog-card-body">
            <time class="blog-date" datetime={post.published_at}>{postDate(post.published_at)}</time>
            <h2 class="blog-card-title">{post.title}</h2>
            {#if post.excerpt}<p class="blog-card-excerpt">{post.excerpt}</p>{/if}

            {#if post.tags?.length}
              <div class="blog-card-tags">
                {#each post.tags as name}<span>#{name}</span>{/each}
              </div>
            {/if}
          </div>
        </a>
      </li>
    {/each}
  </ul>
{/if}
