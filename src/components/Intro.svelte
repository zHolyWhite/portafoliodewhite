<script>
  import { onMount, tick } from "svelte";
  import { fade } from "svelte/transition";
  import { playMusic } from "../lib/music.js";
  import { bootLog } from "../data/bootLog";

  const NAME = "zHolyWhite";
  const LOADING_MS = 3500;
  const LETTER_DELAY_MS = 90;
  const LETTER_ANIMATION_MS = 500;
  const NAME_HOLD_MS = 1000;
  const BOOT_LINE_MS = 45;

  const LOADING_GIF = "/assets/gifs/loadingif.gif";
  const LOADING_TEXT = "El portafolio esta cargando!";
  const PROMPT_TEXT = "Presiona click para acceder a esta web";

  const statusLabels = {
    ok: "  OK  ",
    warn: " WARN ",
    fail: "FAILED",
  };

  const letters = Array.from(NAME);

  let phase = "loading";
  let visible = true;
  let button;
  let reducedMotion = false;
  let shownLines = 0;
  let terminal;

  async function followTerminal() {
    await tick();
    if (terminal) terminal.scrollTop = terminal.scrollHeight;
  }

  function lineDelay(line) {
    if (line.delay) return line.delay;
    if (Math.random() < 0.3) return 8;
    return Math.round(BOOT_LINE_MS * (0.4 + Math.random() * 1.4));
  }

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

  function boot() {
    phase = "boot";

    if (reducedMotion) {
      shownLines = bootLog.length;
      phase = "prompt";
      void followTerminal();
      return;
    }

    let elapsed = 0;

    bootLog.forEach((line, index) => {
      elapsed += lineDelay(line);
      schedule(() => {
        shownLines = index + 1;
        void followTerminal();
      }, elapsed);
    });

    schedule(() => {
      phase = "prompt";
      void followTerminal();
    }, elapsed + 350);
  }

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

    schedule(boot, LOADING_MS);

    return () => {
      timers.forEach(window.clearTimeout);
      completeIntro();
    };
  });
</script>

<svelte:window on:click={start} />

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
    {:else if phase === "boot" || phase === "prompt"}
      <div
        bind:this={terminal}
        class="terminal"
        data-ready={phase === "prompt" || undefined}
      >
        {#each bootLog.slice(0, shownLines) as line}
          <p class="terminal-line">
            {#if line.status}[<span class="boot-status" data-status={line.status}>{statusLabels[line.status]}</span>] {/if}{line.text}
          </p>
        {/each}

        {#if phase === "boot"}
          <span class="entry-caret boot-caret" aria-hidden="true">_</span>
        {:else}
          <button
            bind:this={button}
            class="entry-button"
            type="button"
            on:click={start}
          >
            {PROMPT_TEXT}<span class="entry-caret" aria-hidden="true">_</span>
          </button>
        {/if}
      </div>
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
    grid-template-rows: minmax(0, 1fr);
    grid-template-columns: minmax(0, 1fr);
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

  .terminal {
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
    align-self: stretch;
    justify-self: stretch;
    overflow: hidden;
    color: #bdbdbd;
    font-family: Consolas, "DejaVu Sans Mono", "Courier New", monospace;
    font-size: clamp(0.72rem, 2.4vw, 0.95rem);
    line-height: 1.45;
    text-align: left;
  }

  .terminal[data-ready] {
    cursor: pointer;
  }

  .terminal-line {
    min-height: 1.45em;
    margin: 0;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  .boot-status {
    white-space: pre;
  }

  .boot-status[data-status="ok"] {
    color: #5fd35f;
  }

  .boot-status[data-status="warn"] {
    color: #e5c07b;
  }

  .boot-status[data-status="fail"] {
    color: #ff5f5f;
  }

  .boot-caret {
    align-self: flex-start;
    color: #bdbdbd;
    line-height: 1.45;
  }

  .entry-button {
    align-self: flex-start;
    margin-top: 1rem;
    padding: 0;
    color: #ffffff;
    font: inherit;
    text-align: left;
    cursor: pointer;
    background: none;
    border: 0;
    border-radius: 0;
  }

  .entry-button:focus-visible {
    outline: 1px dashed rgb(255 255 255 / 60%);
    outline-offset: 4px;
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
  }
</style>