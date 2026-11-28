<script>
  import AudioWaveform from "./AudioWaveform.svelte";
</script>

<div class="page-background" aria-hidden="true">
  <div class="background-wallpaper"></div>
  <AudioWaveform />
</div>

<style>
  .page-background {
    position: fixed;
    inset: 0;
    z-index: 0;
    overflow: hidden;
    pointer-events: none;
    background: #e0e7ee;
  }

  .background-wallpaper {
    position: absolute;
    inset: 0;
    z-index: 0;
    background:
      linear-gradient(
        135deg,
        rgb(255 255 255 / 12%),
        rgb(215 233 252 / 18%)
      ),
      url("/assets/backgrounds/wallpaper.jpg") center / cover no-repeat;
  }
</style>