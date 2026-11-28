<script>
  import { onMount } from "svelte";
  import { supabase } from "../lib/supabase.js";

  let projects = [];
  let loading = true;
  let message = "";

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
</script>

<div class="xp-box-body project-list">
  {#if loading}
    <p class="widget-message" role="status">Cargando proyectos...</p>
  {:else if !projects.length}
    <p class="widget-message" role="status">{message}</p>
  {:else}
    {#each projects as project, index (project.id)}
      <article class="project-card" data-has-image={project.image_url ? true : undefined}>
        {#if project.image_url}
          <img
            class="project-image"
            src={project.image_url}
            alt=""
            loading="lazy"
            decoding="async"
          />
        {/if}

        <div class="project-info">
          <div class="project-meta">
            <span class="project-number">{String(index + 1).padStart(2, "0")}</span>
            {#if project.category}<span>{project.category}</span>{/if}
          </div>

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
            <p class="project-description">{project.description}</p>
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
