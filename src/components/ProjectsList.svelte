<script>
  import { onMount, tick } from "svelte";
  import { supabase } from "../lib/supabase.js";

  let projects = [];
  let loading = true;
  let message = "";

  let expanded = {};
  let clamped = {};

  let viewer;
  let viewerProject = null;
  let zoomed = false;
  let origin = "50% 50%";

  onMount(() => {
    let disposed = false;

    async function loadProjects() {
      if (!supabase) {
        message = "Los proyectos todavía no están configurados.";
        loading = false;
        return;
      }

      try {
        const { data, error } = await supabase
          .from("projects")
          .select("id, title, category, description, technologies, href, image_url")
          .eq("published", true)
          .order("position", { ascending: true })
          .order("created_at", { ascending: false });

        if (error) throw error;
        if (disposed) return;

        projects = data ?? [];
        if (!projects.length) message = "Pronto subiré proyectos por aquí :)";
      } catch {
        if (!disposed) message = "No se pudieron cargar los proyectos.";
      } finally {
        if (!disposed) loading = false;
      }
    }

    void loadProjects();

    return () => {
      disposed = true;
    };
  });

  function overflow(node, id) {
    const check = () => {
      if (expanded[id]) return;
      clamped = { ...clamped, [id]: node.scrollHeight > node.clientHeight + 1 };
    };

    const observer = new ResizeObserver(check);
    observer.observe(node);
    check();

    return {
      destroy: () => observer.disconnect(),
    };
  }

  function toggleText(id) {
    expanded = { ...expanded, [id]: !expanded[id] };
  }

  async function openViewer(project) {
    viewerProject = project;
    zoomed = false;
    origin = "50% 50%";
    await tick();
    viewer?.showModal();
  }

  function closeViewer() {
    viewer?.close();
  }

  function onViewerClose() {
    viewerProject = null;
    zoomed = false;
  }

  function pointAt(event) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    origin = `${Math.min(100, Math.max(0, x))}% ${Math.min(100, Math.max(0, y))}%`;
  }

  function toggleZoom(event) {
    if (!zoomed) pointAt(event);
    zoomed = !zoomed;
  }

  function pan(event) {
    if (zoomed) pointAt(event);
  }

  function backdrop(node) {
    const onClick = (event) => {
      if (event.target === node) node.close();
    };

    node.addEventListener("click", onClick);

    return {
      destroy: () => node.removeEventListener("click", onClick),
    };
  }
</script>

<div class="xp-box-body project-list">
  {#if loading}
    <p class="widget-message" role="status">Cargando proyectos...</p>
  {:else if !projects.length}
    <p class="widget-message" role="status">{message}</p>
  {:else}
    {#each projects as project (project.id)}
      <article class="project-card" data-has-image={project.image_url ? true : undefined}>
        {#if project.image_url}
          <button
            class="project-image-button"
            type="button"
            aria-label={`Ver imagen de ${project.title}`}
            on:click={() => openViewer(project)}
          >
            <img
              class="project-image"
              src={project.image_url}
              alt=""
              loading="lazy"
              decoding="async"
            />
            <span class="project-image-hint" aria-hidden="true">⤢</span>
          </button>
        {/if}

        <div class="project-info">
          {#if project.category}
            <span class="project-category">{project.category}</span>
          {/if}

          <h3 class="project-title">
            {#if project.href}
              <a href={project.href} target="_blank" rel="noopener noreferrer">
                {project.title}<span aria-hidden="true"> ↗</span>
              </a>
            {:else}
              {project.title}
            {/if}
          </h3>

          {#if project.description}
            <p
              id={`project-text-${project.id}`}
              class="project-description"
              data-open={expanded[project.id] || undefined}
              use:overflow={project.id}
            >
              {project.description}
            </p>

            {#if clamped[project.id] || expanded[project.id]}
              <button
                class="project-more"
                type="button"
                aria-expanded={Boolean(expanded[project.id])}
                aria-controls={`project-text-${project.id}`}
                on:click={() => toggleText(project.id)}
              >
                {expanded[project.id] ? "Ver menos" : "Ver texto completo"}
              </button>
            {/if}
          {/if}

          {#if project.technologies?.length}
            <ul class="project-technologies" aria-label="Technologies">
              {#each project.technologies as technology}
                <li>{technology}</li>
              {/each}
            </ul>
          {/if}
        </div>
      </article>
    {/each}
  {/if}
</div>

<dialog
  bind:this={viewer}
  class="project-viewer"
  aria-label={viewerProject ? `Imagen de ${viewerProject.title}` : "Imagen"}
  on:close={onViewerClose}
  use:backdrop
>
  {#if viewerProject}
    <div class="project-viewer-bar">
      <span class="project-viewer-title">{viewerProject.title}</span>
      <span class="project-viewer-tip">{zoomed ? "Click para alejar" : "Click para zoom"}</span>
      <button class="project-viewer-close" type="button" aria-label="Cerrar" on:click={closeViewer}>✕</button>
    </div>

    <button
      class="project-viewer-stage"
      type="button"
      data-zoomed={zoomed || undefined}
      aria-label={zoomed ? "Alejar imagen" : "Acercar imagen"}
      on:click={toggleZoom}
      on:mousemove={pan}
    >
      <img
        src={viewerProject.image_url}
        alt={viewerProject.title}
        style:transform-origin={origin}
      />
    </button>
  {/if}
</dialog>
