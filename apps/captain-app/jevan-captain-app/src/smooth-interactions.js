// Vanilla JS for smooth UI experience (ripples, haptic touch feedback, audio chime, smooth scroll)

let soundEnabled = true;
let hapticEnabled = true;
let sharedAudioCtx = null;

export function setSoundEnabled(val) {
  soundEnabled = val;
}

export function setHapticEnabled(val) {
  hapticEnabled = val;
}

function getAudioContext() {
  if (typeof window === "undefined") return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === "suspended") {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

// Synthesized audio feedback using a single reused Web AudioContext - ONLY for notifications/alerts
export function playChime(type = "notification") {
  if (!soundEnabled || typeof window === "undefined") return;
  if (type !== "bell" && type !== "notification") return;

  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    // Warm, clear restaurant bell chime for notifications
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(587.33, ctx.currentTime + 0.38);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.38);
    osc.start();
    osc.stop(ctx.currentTime + 0.38);
  } catch {
    // Graceful fallback if audio is blocked by browser policy
  }
}

export function triggerHaptic(duration = 10) {
  if (!hapticEnabled || typeof navigator === "undefined" || !navigator.vibrate) return;
  try {
    navigator.vibrate(duration);
  } catch {
    // Ignored on unsupported devices
  }
}

const RIPPLE_SELECTOR =
  "button, .table-card, .segmented button, .category-scroller button, .qty-control button, .filter-chip";

export function initSmoothUi() {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return () => {};
  }

  const activeTimers = new Set();

  const onPointerDown = (e) => {
    const target = e.target.closest(RIPPLE_SELECTOR);
    if (!target) return;

    triggerHaptic(8);

    // Batch layout read before DOM write to avoid forced synchronous layout thrashing
    const rect = target.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 1.5;
    const x = e.clientX - rect.left - size / 2;
    const y = e.clientY - rect.top - size / 2;

    const ripple = document.createElement("span");
    ripple.className = "vanilla-ripple";
    ripple.style.width = `${size}px`;
    ripple.style.height = `${size}px`;
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;
    target.appendChild(ripple);

    let cleaned = false;
    let fallbackTimer = 0;

    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      window.clearTimeout(fallbackTimer);
      activeTimers.delete(fallbackTimer);
      target.removeEventListener("pointerup", cleanup);
      target.removeEventListener("pointerleave", cleanup);
      target.removeEventListener("pointercancel", cleanup);

      ripple.classList.add("vanilla-ripple-fade");
      const removeTimer = window.setTimeout(() => {
        activeTimers.delete(removeTimer);
        ripple.remove();
      }, 260);
      activeTimers.add(removeTimer);
    };

    target.addEventListener("pointerup", cleanup, { once: true, passive: true });
    target.addEventListener("pointerleave", cleanup, { once: true, passive: true });
    target.addEventListener("pointercancel", cleanup, { once: true, passive: true });
    fallbackTimer = window.setTimeout(cleanup, 420);
    activeTimers.add(fallbackTimer);
  };

  document.addEventListener("pointerdown", onPointerDown, { passive: true });

  return () => {
    document.removeEventListener("pointerdown", onPointerDown);
    activeTimers.forEach((id) => window.clearTimeout(id));
    activeTimers.clear();
  };
}

// Smooth scroll element into view horizontally in container
export function smoothScrollToElement(container, element) {
  if (!container || !element) return;
  const containerRect = container.getBoundingClientRect();
  const elementRect = element.getBoundingClientRect();
  const offset = elementRect.left - containerRect.left - (containerRect.width / 2) + (elementRect.width / 2);
  container.scrollBy({ left: offset, behavior: "smooth" });
}
