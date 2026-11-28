<script>
  import { onMount } from "svelte";
  import { adminClient, PROJECT_BUCKET } from "../lib/supabaseAdmin.js";

  const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
  const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

  const emptyForm = () => ({
    id: null,
    title: "",
    category: "",
    description: "",
    technologies: "",
    href: "",
    image_url: "",
    published: true,
  });

  let status = "checking";
  let session = null;
  let email = "";
  let password = "";
  let authError = "";
  let busy = false;

  let projects = [];
  let form = emptyForm();
  let imageFile = null;
  let imageInput;
  let formError = "";
  let notice = "";

  $: editing = Boolean(form.id);
  $: preview = imageFile ? URL.createObjectURL(imageFile) : form.image_url;

  async function checkAdmin() {
    const { data, error } = await adminClient.rpc("is_admin");
    if (error) throw error;
    return data === true;
  }

  async function enter(currentSession) {
    session = currentSession;

    if (!session) {
      status = "login";
      return;
    }

    try {
      status = (await checkAdmin()) ? "ready" : "denied";
      if (status === "ready") await loadProjects();
    } catch {
      status = "login";
      authError = "No se pudo verificar la cuenta.";
    }
  }

  async function login() {
    if (busy) return;
    authError = "";
    busy = true;

    try {
      const { data, error } = await adminClient.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw error;

      password = "";
      await enter(data.session);
    } catch {
      authError = "Email o contraseña incorrectos.";
    } finally {
      busy = false;
    }
  }

  async function logout() {
    await adminClient.auth.signOut();
    session = null;
    projects = [];
    form = emptyForm();
    status = "login";
  }

  async function loadProjects() {
    const { data, error } = await adminClient
      .from("projects")
      .select("*")
      .order("position", { ascending: true })
      .order("created_at", { ascending: false });

    if (error) {
      notice = "No se pudieron cargar los proyectos.";
      return;
    }

    projects = data ?? [];
  }

  function edit(project) {
    form = {
      ...project,
      technologies: (project.technologies ?? []).join(", "),
      href: project.href ?? "",
      image_url: project.image_url ?? "",
    };
    clearImage();
    formError = "";
    notice = "";
  }

  function resetForm() {
    form = emptyForm();
    clearImage();
    formError = "";
  }

  function clearImage() {
    imageFile = null;
    if (imageInput) imageInput.value = "";
  }

  function pickImage(event) {
    const file = event.currentTarget.files?.[0] ?? null;
    formError = "";

    if (!file) {
      imageFile = null;
      return;
    }

    if (!IMAGE_TYPES.includes(file.type)) {
      formError = "La imagen debe ser PNG, JPG, WebP o GIF.";
      clearImage();
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      formError = "La imagen pesa mas de 2 MB.";
      clearImage();
      return;
    }

    imageFile = file;
  }

  async function uploadImage(file) {
    const ext = file.name.split(".").pop()?.toLowerCase() || "png";
    const path = `${crypto.randomUUID()}.${ext}`;

    const { error } = await adminClient.storage
      .from(PROJECT_BUCKET)
      .upload(path, file, { contentType: file.type, upsert: false });
    if (error) throw error;

    return adminClient.storage.from(PROJECT_BUCKET).getPublicUrl(path).data.publicUrl;
  }

  function storagePath(url) {
    const marker = `/object/public/${PROJECT_BUCKET}/`;
    const index = url?.indexOf(marker) ?? -1;
    return index === -1 ? null : url.slice(index + marker.length);
  }

  async function removeImage(url) {
    const path = storagePath(url);
    if (path) await adminClient.storage.from(PROJECT_BUCKET).remove([path]);
  }

  async function save() {
    if (busy) return;
    formError = "";
    notice = "";

    const title = form.title.trim();
    const href = form.href.trim();

    if (!title) {
      formError = "El proyecto necesita un titulo.";
      return;
    }

    if (href && !/^https?:\/\//i.test(href)) {
      formError = "El link tiene que empezar con http:// o https://";
      return;
    }

    busy = true;

    try {
      const oldImage = form.image_url || null;
      let imageUrl = oldImage;

      if (imageFile) imageUrl = await uploadImage(imageFile);

      const row = {
        title,
        category: form.category.trim(),
        description: form.description.trim(),
        technologies: form.technologies
          .split(",")
          .map((tech) => tech.trim())
          .filter(Boolean),
        href: href || null,
        image_url: imageUrl,
        published: form.published,
      };

      if (editing) {
        const { error } = await adminClient.from("projects").update(row).eq("id", form.id);
        if (error) throw error;
      } else {
        const last = projects.at(-1)?.position ?? -1;
        const { error } = await adminClient
          .from("projects")
          .insert({ ...row, position: last + 1 });
        if (error) throw error;
      }

      if (imageFile && oldImage && oldImage !== imageUrl) await removeImage(oldImage);

      notice = editing ? "Proyecto actualizado." : "Proyecto creado.";
      resetForm();
      await loadProjects();
    } catch {
      formError = "No se pudo guardar el proyecto.";
    } finally {
      busy = false;
    }
  }

  async function dropImage() {
    if (!editing || !form.image_url || busy) return;
    busy = true;

    try {
      const { error } = await adminClient
        .from("projects")
        .update({ image_url: null })
        .eq("id", form.id);
      if (error) throw error;

      await removeImage(form.image_url);
      form = { ...form, image_url: "" };
      await loadProjects();
    } catch {
      formError = "No se pudo quitar la imagen.";
    } finally {
      busy = false;
    }
  }

  async function remove(project) {
    if (busy) return;
    if (!confirm(`Borrar "${project.title}"? No se puede deshacer.`)) return;
    busy = true;

    try {
      const { error } = await adminClient.from("projects").delete().eq("id", project.id);
      if (error) throw error;

      if (project.image_url) await removeImage(project.image_url);
      if (form.id === project.id) resetForm();

      notice = "Proyecto borrado.";
      await loadProjects();
    } catch {
      notice = "No se pudo borrar el proyecto.";
    } finally {
      busy = false;
    }
  }

  async function togglePublished(project) {
    if (busy) return;
    busy = true;

    const { error } = await adminClient
      .from("projects")
      .update({ published: !project.published })
      .eq("id", project.id);

    if (error) notice = "No se pudo cambiar la visibilidad.";
    await loadProjects();
    busy = false;
  }

  async function move(index, direction) {
    const target = index + direction;
    if (busy || target < 0 || target >= projects.length) return;
    busy = true;

    const reordered = [...projects];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];

    try {
      const results = await Promise.all(
        reordered.map((project, position) =>
          adminClient.from("projects").update({ position }).eq("id", project.id),
        ),
      );
      if (results.some((result) => result.error)) throw new Error("orden");
    } catch {
      notice = "No se pudo cambiar el orden.";
    }

    await loadProjects();
    busy = false;
  }

  onMount(() => {
    if (!adminClient) {
      status = "missing";
      return;
    }

    void adminClient.auth.getSession().then(({ data }) => enter(data.session));
  });
</script>

<div class="admin">
  <header class="admin-head xp-box">
    <h1 class="xp-box-title">Panel de proyectos</h1>

    {#if status === "ready" || status === "denied"}
      <div class="admin-user">
        <span>{session?.user?.email}</span>
        <button class="admin-button" type="button" on:click={logout}>Salir</button>
      </div>
    {/if}
  </header>

  {#if status === "checking"}
    <p class="admin-note" role="status">Cargando...</p>
  {:else if status === "missing"}
    <section class="xp-box">
      <div class="xp-box-body">
        <p class="admin-note">
          Falta configurar Supabase. Revisa <code>PUBLIC_SUPABASE_URL</code> y
          <code>PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> en el <code>.env</code>.
        </p>
      </div>
    </section>
  {:else if status === "login"}
    <section class="xp-box admin-login" aria-labelledby="login-title">
      <h2 id="login-title" class="xp-box-title">Login</h2>

      <form class="xp-box-body admin-form" on:submit|preventDefault={login}>
        <label>
          Email
          <input type="email" bind:value={email} autocomplete="username" required />
        </label>

        <label>
          Contraseña
          <input
            type="password"
            bind:value={password}
            autocomplete="current-password"
            required
          />
        </label>

        {#if authError}<p class="admin-error" role="alert">{authError}</p>{/if}

        <button class="admin-button admin-button--main" type="submit" disabled={busy}>
          {busy ? "Entrando..." : "Entrar"}
        </button>
      </form>
    </section>
  {:else if status === "denied"}
    <section class="xp-box">
      <div class="xp-box-body">
        <p class="admin-note">Esta cuenta no tiene permisos de admin.</p>
      </div>
    </section>
  {:else}
    <div class="admin-grid">
      <section class="xp-box" aria-labelledby="form-title">
        <h2 id="form-title" class="xp-box-title">
          {editing ? "Editar proyecto" : "Nuevo proyecto"}
        </h2>

        <form class="xp-box-body admin-form" on:submit|preventDefault={save}>
          <label>
            Titulo
            <input bind:value={form.title} maxlength="80" required />
          </label>

          <label>
            Categoria
            <input bind:value={form.category} maxlength="40" placeholder="Minecraft, Web app..." />
          </label>

          <label>
            Descripcion
            <textarea bind:value={form.description} maxlength="600" rows="4"></textarea>
          </label>

          <label>
            Tecnologias <small>(separadas por coma)</small>
            <input bind:value={form.technologies} placeholder="Java, Fabric" />
          </label>

          <label>
            Link
            <input type="url" bind:value={form.href} placeholder="https://..." />
          </label>

          <label>
            Imagen <small>(max 2 MB)</small>
            <input
              bind:this={imageInput}
              type="file"
              accept={IMAGE_TYPES.join(",")}
              on:change={pickImage}
            />
          </label>

          {#if preview}
            <div class="admin-preview">
              <img src={preview} alt="Vista previa" />
              {#if imageFile}
                <button class="admin-button" type="button" on:click={clearImage}>
                  Cancelar imagen
                </button>
              {:else if editing}
                <button class="admin-button" type="button" on:click={dropImage} disabled={busy}>
                  Quitar imagen
                </button>
              {/if}
            </div>
          {/if}

          <label class="admin-check">
            <input type="checkbox" bind:checked={form.published} />
            Publicado
          </label>

          {#if formError}<p class="admin-error" role="alert">{formError}</p>{/if}

          <div class="admin-actions">
            <button class="admin-button admin-button--main" type="submit" disabled={busy}>
              {busy ? "Guardando..." : editing ? "Guardar cambios" : "Crear proyecto"}
            </button>
            {#if editing}
              <button class="admin-button" type="button" on:click={resetForm}>Cancelar</button>
            {/if}
          </div>
        </form>
      </section>

      <section class="xp-box" aria-labelledby="list-title">
        <h2 id="list-title" class="xp-box-title">Proyectos ({projects.length})</h2>

        <div class="xp-box-body">
          {#if notice}<p class="admin-note" role="status">{notice}</p>{/if}

          {#if !projects.length}
            <p class="admin-note">Todavia no hay proyectos.</p>
          {:else}
            <ul class="admin-list">
              {#each projects as project, index (project.id)}
                <li class="admin-item" data-draft={!project.published || undefined}>
                  {#if project.image_url}
                    <img class="admin-thumb" src={project.image_url} alt="" />
                  {:else}
                    <span class="admin-thumb" aria-hidden="true"></span>
                  {/if}

                  <div class="admin-item-info">
                    <strong>{project.title}</strong>
                    <span>{project.category || "Sin categoria"}{project.published ? "" : " · oculto"}</span>
                  </div>

                  <div class="admin-item-actions">
                    <button
                      class="admin-icon"
                      type="button"
                      aria-label="Subir"
                      on:click={() => move(index, -1)}
                      disabled={busy || index === 0}>▲</button
                    >
                    <button
                      class="admin-icon"
                      type="button"
                      aria-label="Bajar"
                      on:click={() => move(index, 1)}
                      disabled={busy || index === projects.length - 1}>▼</button
                    >
                    <button class="admin-button" type="button" on:click={() => togglePublished(project)} disabled={busy}>
                      {project.published ? "Ocultar" : "Publicar"}
                    </button>
                    <button class="admin-button" type="button" on:click={() => edit(project)}>Editar</button>
                    <button
                      class="admin-button admin-button--danger"
                      type="button"
                      on:click={() => remove(project)}
                      disabled={busy}>Borrar</button
                    >
                  </div>
                </li>
              {/each}
            </ul>
          {/if}
        </div>
      </section>
    </div>
  {/if}
</div>
