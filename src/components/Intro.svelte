<script>
  import { onMount } from "svelte";
  import { fade } from "svelte/transition";
  import { playMusic } from "../lib/music.js";

  const LOADING_MS = 3500;
  const FADE_MS = 700;

  const LOADING_GIF = "/assets/gifs/loadingif.gif";
  const LOADING_TEXT = "El portafolio esta cargando!";

  let visible = true;
  let previousOverflow = "";
  let timer;

  function completeIntro() {
    delete document.documentElement.dataset.intro;
    document.documentElement.style.overflow = previousOverflow;
  }

  async function startMusic() {
    if (await playMusic()) return;

    const events = ["pointerdown", "keydown"];
    const unlock = () => {
      events.forEach((name) => window.removeEventListener(name, unlock, true));
      void playMusic();
    };

    events.forEach((name) => window.addEventListener(name, unlock, true));
  }

  function finish() {
    visible = false;
    void startMusic();
  }

  onMount(() => {
    const root = document.documentElement;

    previousOverflow = root.style.overflow;
    root.dataset.intro = "playing";
    root.style.overflow = "hidden";

    timer = window.setTimeout(finish, LOADING_MS);

    return () => {
      window.clearTimeout(timer);
      completeIntro();
    };
  });
</script>

{#if visible}
  <div
    class="intro"
    out:fade={{ duration: FADE_MS }}
    on:outroend={completeIntro}
  >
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
</style>