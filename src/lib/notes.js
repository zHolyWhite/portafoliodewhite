import { supabase } from "./supabase.js";

export { IMAGE_ACCEPT, shrinkImage } from "./noteImage.js";

const url = import.meta.env.PUBLIC_SUPABASE_URL?.trim();
export const turnstileKey = import.meta.env.PUBLIC_TURNSTILE_SITE_KEY?.trim() || "";

const SUBMIT_URL = url ? `${url}/functions/v1/submit-note` : "";
const NOTE_FIELDS = "id, name, message, image_url, created_at";

const dateFormat = new Intl.DateTimeFormat("es", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : dateFormat.format(date);
}

export async function fetchNotes({ limit = 24, before } = {}) {
  if (!supabase) throw new Error("sin supabase");

  let query = supabase
    .from("guestbook_notes")
    .select(NOTE_FIELDS)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (before) query = query.lt("created_at", before);

  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function sendNote({ name, message, website, token, image }) {
  if (!SUBMIT_URL) {
    return { ok: false, message: "Las notas todavía no están configuradas." };
  }

  const body = new FormData();
  body.append("name", name);
  body.append("message", message);
  body.append("website", website ?? "");
  body.append("token", token ?? "");
  if (image) body.append("image", image);

  try {
    const res = await fetch(SUBMIT_URL, { method: "POST", body });
    const data = await res.json().catch(() => ({}));

    if (res.ok && data.id) return { ok: true, id: data.id };
    return { ok: false, code: data.error, message: data.message || "No se pudo enviar la nota." };
  } catch {
    return { ok: false, message: "No hay conexión. Inténtalo de nuevo." };
  }
}

let turnstileScript;

export function loadTurnstile() {
  if (!turnstileKey) return Promise.resolve(null);
  if (window.turnstile) return Promise.resolve(window.turnstile);

  turnstileScript ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.turnstile);
    script.onerror = () => {
      turnstileScript = undefined;
      reject(new Error("turnstile"));
    };
    document.head.appendChild(script);
  });

  return turnstileScript;
}
