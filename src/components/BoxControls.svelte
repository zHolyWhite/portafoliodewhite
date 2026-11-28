<script>
  export let minimized = false;
</script>

<div class="box-controls">
  <button
    class="box-control"
    type="button"
    data-win="min"
    aria-label={minimized ? "Restaurar" : "Minimizar"}
    aria-expanded={!minimized}
  ></button>
  <button
    class="box-control box-control--close"
    type="button"
    data-win="close"
    aria-label="Cerrar"
  ></button>
</div>
