<script>
  import { onDestroy, onMount } from "svelte";
  import { fetchContacts } from "../lib/content.js";

  let contacts = [];
  let state = "loading";
  let copied = "";
  let timer;

  async function copy(contact) {
    try {
      await navigator.clipboard.writeText(contact.value);
      copied = contact.id;
      clearTimeout(timer);
      timer = setTimeout(() => (copied = ""), 1600);
    } catch {
      copied = "";
    }
  }

  onMount(async () => {
    try {
      contacts = await fetchContacts();
      state = "ready";
    } catch {
      state = "error";
    }
  });

  onDestroy(() => clearTimeout(timer));
</script>

{#if state === "loading"}
  <p class="content-empty" role="status">Cargando contactos...</p>
{:else if state === "error"}
  <p class="content-empty">No se pudieron cargar los contactos :(</p>
{:else if !contacts.length}
  <p class="content-empty">Todavía no hay contactos por aquí.</p>
{:else}
  <ul class="contact-grid">
    {#each contacts as contact, index (contact.id)}
      <li class="contact-card" style={`--delay: ${Math.min(index, 10) * 60}ms`}>
        <span class="contact-icon" aria-hidden="true">{contact.icon || "💬"}</span>

        <div class="contact-info">
          <span class="contact-label">{contact.label}</span>
          {#if contact.href}
            <a class="contact-value" href={contact.href} target={contact.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer">
              {contact.value}
            </a>
          {:else}
            <span class="contact-value">{contact.value}</span>
          {/if}
        </div>

        <button class="contact-copy" type="button" on:click={() => copy(contact)} aria-label={`Copiar ${contact.label}`}>
          {copied === contact.id ? "¡copiado!" : "copiar"}
        </button>
      </li>
    {/each}
  </ul>
{/if}
