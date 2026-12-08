// Demo mode is on when .env contains VITE_USE_DEMO=true
export const USE_DEMO = import.meta.env.VITE_USE_DEMO === "true";

export const DEMO_STORAGE_KEY = "fms_demo_state";

// Forget everything the demo saved (sign-in, edited profile, read notifications)
export function resetDemo() {
  try {
    localStorage.removeItem(DEMO_STORAGE_KEY);
  } catch {
    /* ignore */
  }
  window.location.assign("/login");
}