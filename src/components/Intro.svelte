<script>
  import { onMount } from "svelte";
  import { fade } from "svelte/transition";
  import { playMusic } from "../lib/music.js";

  const NAME = "zHolyWhite";
  const LOADING_MS = 3500;
  const LETTER_DELAY_MS = 90;
  const LETTER_ANIMATION_MS = 500;
  const NAME_HOLD_MS = 1000;

  const LOADING_GIF = "/assets/gifs/loadingif.gif";
  const LOADING_TEXT = "El portafolio esta cargando!";
  const ENTRY_TEXT = "Haz click aqui para entrar al portafolio c:";

  const letters = Array.from(NAME);

  let phase = "loading";
  let visible = true;
  let button;
  let reducedMotion = false;

  const timers = [];

  $: if (phase === "prompt" && button) {
    button.focus({ preventScroll: true });
  }

  function schedule(callback, delay) {
    timers.push(window.setTimeout(callback, delay));
  }

  function finish() {
    visible = false;
  }

  function completeIntro() {
    delete document.documentElement.dataset.intro;
    document.documentElement.style.overflow = previousOverflow;
  }

  let previousOverflow = "";

  function start() {
    if (phase !== "prompt") return;

    void playMusic();
    phase = "name";

    const nameDuration = reducedMotion
      ? NAME_HOLD_MS
      : (letters.length - 1) * LETTER_DELAY_MS +
        LETTER_ANIMATION_MS +
        NAME_HOLD_MS;

    schedule(finish, nameDuration);
  }

  onMount(() => {
    const root = document.documentElement;

    previousOverflow = root.style.overflow;
    reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    root.dataset.intro = "playing";
    root.style.overflow = "hidden";

    schedule(() => {
      phase = "prompt";
    }, LOADING_MS);

    return () => {
      timers.forEach(window.clearTimeout);
      completeIntro();
    };
  });
</script>

{#if visible}
  <div
    class="intro"
    out:fade={{ duration: reducedMotion ? 0 : 500 }}
    on:outroend={completeIntro}
  >
    {#if phase === "loading"}
      <div class="loader" role="status">
        <img
          class="loader-gif"
          src={LOADING_GIF}
          alt=""
          width="540"
          height="384"
          decoding="async"
        />
        <p class="loader-title">{LOADING_TEXT}</p>
      </div>
    {:else if phase === "prompt"}
      <button
        bind:this={button}
        class="entry-button"
        type="button"
        on:click={start}
      >
        <span class="entry-symbol" aria-hidden="true">&gt;</span>
        <span>{ENTRY_TEXT}</span>
        <span class="entry-caret" aria-hidden="true">_</span>
      </button>
    {:else}
      <h1 class="intro-name" aria-label={NAME}>
        {#each letters as letter, index}
          <span
            class="intro-letter"
            style={`--letter-delay: ${index * LETTER_DELAY_MS}ms`}
            aria-hidden="true"
          >
            {letter}
          </span>
        {/each}
      </h1>
    {/if}
  </div>
{/if}

<style>
  .intro {
    position: fixed;
    inset: 0;
    z-index: 100;
    display: grid;
    place-items: center;
    box-sizing: border-box;
    min-height: 100svh;
    padding: 1.5rem;
    overflow: hidden;
    color: #ffffff;
    background: #050505;
  }

  .intro::before {
    position: absolute;
    inset: 0;
    content: "";
    pointer-events: none;
    background: repeating-linear-gradient(
      180deg,
      rgb(255 255 255 / 2%) 0,
      rgb(255 255 255 / 2%) 1px,
      transparent 1px,
      transparent 4px
    );
  }

  .loader {
    position: relative;
    display: grid;
    justify-items: center;
    gap: 1.25rem;
    max-width: 100%;
  }

  .loader-gif {
    display: block;
    width: min(20rem, 80vw);
    height: auto;
  }

  .loader-title {
    margin: 0;
    color: #ffffff;
    font-family: "MinecraftTen", monospace;
    font-size: clamp(1.25rem, 5vw, 2.25rem);
    font-weight: 400;
    line-height: 1.3;
    text-align: center;
  }

  .entry-button {
    display: inline-flex;
    align-items: baseline;
    gap: 0.6rem;
    max-width: 100%;
    padding: 0.5rem 0.25rem;
    color: rgb(255 255 255 / 80%);
    font-family: var(--font-pixel, "Minecraft", monospace);
    font-size: clamp(1rem, 4vw, 1.3rem);
    font-weight: 400;
    line-height: 1.4;
    text-align: left;
    cursor: pointer;
    background: none;
    border: 0;
    border-radius: 0;
    transition: color 150ms ease;
  }

  .entry-button:hover {
    color: #ffffff;
  }

  .entry-button:focus-visible {
    color: #ffffff;
    outline: 1px dashed rgb(255 255 255 / 60%);
    outline-offset: 6px;
  }

  .entry-symbol {
    flex-shrink: 0;
  }

  .entry-caret {
    flex-shrink: 0;
    animation: caret-blink 1s steps(1) infinite;
  }

  .intro-name {
    display: flex;
    justify-content: center;
    margin: 0;
    color: #ffffff;
    font-family: "MinecraftTen", monospace;
    font-size: clamp(1.75rem, 8vw, 4.5rem);
    font-weight: 400;
    line-height: 1.3;
    white-space: nowrap;
  }

  .intro-letter {
    display: inline-block;
    animation: letter-place 500ms cubic-bezier(0.22, 1, 0.36, 1) both;
    animation-delay: var(--letter-delay);
  }

  @keyframes caret-blink {
    50% {
      opacity: 0;
    }
  }

  @keyframes letter-place {
    from {
      opacity: 0;
      transform: translateY(16px);
    }

    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .entry-caret,
    .intro-letter {
      animation: none;
    }

    .entry-button {
      transition: none;
    }
  }
</style>