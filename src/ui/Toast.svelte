<script lang="ts">
  let { message }: { message: string | null } = $props();
</script>

<!-- Always in the page, so screen readers hear each message as it appears. -->
<div class="toast" class:shown={message !== null} role="status">{message ?? ''}</div>

<style>
  .toast {
    position: fixed;
    left: 50%;
    bottom: calc(var(--bottom-height) + env(safe-area-inset-bottom) + 12px);
    max-width: calc(100% - 32px);
    padding: 10px 16px;
    border-radius: 12px;
    background: var(--text);
    color: var(--bar);
    font-weight: 700;
    font-size: 15px;
    text-align: center;
    transform: translate(-50%, 8px);
    opacity: 0;
    pointer-events: none;
    transition: opacity 150ms ease, transform 150ms ease;
  }
  .toast.shown {
    transform: translate(-50%, 0);
    opacity: 1;
  }
  @media (prefers-reduced-motion: reduce) {
    .toast {
      transition: none;
    }
  }
</style>
