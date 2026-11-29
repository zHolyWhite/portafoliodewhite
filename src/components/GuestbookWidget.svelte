<script>
  import BoxControls from "./BoxControls.svelte";
  import { onMount } from "svelte";
  import {
    fetchNotes,
    formatDate,
    loadTurnstile,
    sendNote,
    IMAGE_ACCEPT,
    shrinkImage,
    turnstileKey,
  } from "../lib/notes.js";

  const REDIRECT_MS = 1600;

  let latest = null;
  let loading = true;
  let loadError = "";

  let name = "";
  let message = "";
  let website = "";
  let image = null;
  let imagePreview = "";
  let imageInput;
  let preparing = false;

  let saving = false;
  let formError = "";
  let sent = false;

  let captchaBox;
  let captchaId = null;
  let token = "";

  $: busy = saving || preparing || sent;

  function resetCaptcha() {
    token = "";
    if (captchaId !== null) window.turnstile?.reset(captchaId);
  }

  function clearImage() {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    image = null;
    imagePreview = "";
    if (imageInput) imageInput.value = "";
  }

  async function pickImage(event) {
    const file = event.currentTarget.files?.[0];
    formError = "";
    if (!file) return;

    preparing = true;
    try {
      const small = await shrinkImage(file);
      clearImage();
      image = small;
      imagePreview = URL.createObjectURL(small);
    } catch (error) {
      clearImage();
      formError =
        error?.message === "pesada"
          ? "Esa imagen pesa demasiado. Prueba con una más ligera."
          : "No pude leer esa imagen, prueba con otro formato.";
    } finally {
      preparing = false;
    }
  }

  async function submitNote() {
    if (busy) return;
    formError = "";

    const cleanName = name.trim();
    const cleanMessage = message.trim();

    if (cleanName.length < 2 || cleanName.length > 40) {
      formError = "Escribe un nombre de entre 2 y 40 caracteres.";
      return;
    }

    if (cleanMessage.length < 3 || cleanMessage.length > 500) {
      formError = "La nota debe tener entre 3 y 500 caracteres.";
      return;
    }

    if (turnstileKey && !token) {
      formError = "Espera un segundo a que se verifique que no eres un bot.";
      return;
    }

    saving = true;
    const result = await sendNote({
      name: cleanName,
      message: cleanMessage,
      website,
      token,
      image,
    });
    saving = false;

    if (!result.ok) {
      formError = result.message;
      resetCaptcha();
      return;
    }

    sent = true;
    window.setTimeout(() => {
      window.location.href = `/notas#nota-${result.id}`;
    }, REDIRECT_MS);
  }

  onMount(() => {
    let disposed = false;

    fetchNotes({ limit: 1 })
      .then((notes) => {
        if (!disposed) latest = notes[0] ?? null;
      })
      .catch(() => {
        if (!disposed) loadError = "No se pudieron cargar las notas.";
      })
      .finally(() => {
        if (!disposed) loading = false;
      });

    if (turnstileKey) {
      loadTurnstile()
        .then((turnstile) => {
          if (disposed || !turnstile || !captchaBox) return;
          captchaId = turnstile.render(captchaBox, {
            sitekey: turnstileKey,
            theme: "light",
            size: "flexible",
            appearance: "interaction-only",
            callback: (value) => (token = value),
            "expired-callback": () => (token = ""),
            "error-callback": () => (token = ""),
          });
        })
        .catch(() => {
          if (!disposed) formError = "No cargó la verificación anti-bots. Recarga la página.";
        });
    }

    return () => {
      disposed = true;
      if (captchaId !== null) window.turnstile?.remove(captchaId);
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    };
  });
</script>

<section class="xp-box guestbook-widget" aria-labelledby="guestbook-title">
  <h2 id="guestbook-title" class="xp-box-title">Deja una nota</h2>
  <BoxControls />

  <div class="xp-box-body">
    <div class="note-preview">
      <span class="note-preview-label">Última nota</span>

      {#if loading}
        <p class="community-message" role="status">Cargando...</p>
      {:else if loadError}
        <p class="community-message" role="status">{loadError}</p>
      {:else if !latest}
        <p class="community-message">Todavía no hay notas. ¡Sé el primero!</p>
      {:else}
        <a class="note-preview-card" href={`/notas#nota-${latest.id}`}>
          {#if latest.image_url}
            <img class="note-preview-thumb" src={latest.image_url} alt="" loading="lazy" />
          {/if}
          <span class="note-preview-text">
            <span class="guestbook-author">{latest.name}</span>
            <span class="note-preview-message">{latest.message}</span>
            <time datetime={latest.created_at}>{formatDate(latest.created_at)}</time>
          </span>
        </a>
      {/if}

      <a class="note-preview-all" href="/notas">Ver todas las notas →</a>
    </div>

    {#if sent}
      <div class="note-sent" role="status">
        <span class="note-sent-icon" aria-hidden="true">✓</span>
        <p class="note-sent-title">revisa tu nota!</p>
        <p class="community-message">Te llevo a las notas...</p>
      </div>
    {:else}
      <form class="guestbook-form" on:submit|preventDefault={submitNote}>
        <label class="guestbook-field">
          <span>Nombre</span>
          <input
            type="text"
            bind:value={name}
            minlength="2"
            maxlength="40"
            autocomplete="nickname"
            placeholder="Tu nombre o alias"
            required
          />
        </label>

        <label class="guestbook-field">
          <span>Tu nota</span>
          <textarea
            bind:value={message}
            minlength="3"
            maxlength="500"
            rows="4"
            placeholder="Deja algo por aquí..."
            required
          ></textarea>
        </label>

        <div class="note-attach">
          {#if imagePreview}
            <div class="note-attach-preview">
              <img src={imagePreview} alt="Imagen adjunta" />
              <button class="note-attach-remove" type="button" on:click={clearImage} aria-label="Quitar imagen">✕</button>
            </div>
          {:else}
            <label class="note-attach-button" data-busy={preparing || undefined}>
              <input
                bind:this={imageInput}
                type="file"
                accept={IMAGE_ACCEPT}
                on:change={pickImage}
                disabled={busy}
              />
              <span aria-hidden="true">🖼</span>
              {preparing ? "Preparando..." : "Adjuntar imagen"}
            </label>
            <small class="note-attach-hint">puedes subir imagenes o gif</small>
          {/if}
        </div>

        <label class="guestbook-trap" aria-hidden="true">
          Website
          <input type="text" bind:value={website} tabindex="-1" autocomplete="off" />
        </label>

        {#if turnstileKey}
          <div class="note-captcha" bind:this={captchaBox}></div>
        {/if}

        <div class="guestbook-form-footer">
          <span class="guestbook-counter">{message.length}/500</span>

          <button class="guestbook-submit" type="submit" disabled={busy}>
            {saving ? "Enviando..." : "Enviar"}
          </button>
        </div>

        <p class="guestbook-moderation">
          Las notas se publican al instante. Insultos, links e imágenes +18 se bloquean solos.
        </p>

        {#if formError}
          <p class="community-message note-error" role="alert">{formError}</p>
        {/if}
      </form>
    {/if}
  </div>
</section>
