import { supabase } from "./supabase.js";

const url = import.meta.env.PUBLIC_SUPABASE_URL?.trim();
export const turnstileKey = import.meta.env.PUBLIC_TURNSTILE_SITE_KEY?.trim() || "";

const SUBMIT_URL = url ? `${url}/functions/v1/submit-note` : "";
const NOTE_FIELDS = "id, name, message, image_url, created_at";

const MAX_SOURCE_BYTES = 8 * 1024 * 1024;
const MAX_GIF_BYTES = 2 * 1024 * 1024;
const MAX_SIDE = 960;
const MAX_UPLOAD_BYTES = 500 * 1024;
const TYPES = new Set(["image/jpeg", "image/png", "image/gif"]);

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

function canvasBlob(canvas, type, quality) {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

export async function shrinkImage(file) {
  if (!TYPES.has(file.type)) throw new Error("tipo");

  if (file.type === "image/gif") {
    if (file.size > MAX_GIF_BYTES) throw new Error("pesada");
    return file;
  }

  if (file.size > MAX_SOURCE_BYTES) throw new Error("pesada");

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  if (file.type === "image/png") {
    ctx.drawImage(bitmap, 0, 0, width, height);
    const png = await canvasBlob(canvas, "image/png");
    if (png && png.size <= MAX_UPLOAD_BYTES) {
      bitmap.close?.();
      return new File([png], "nota.png", { type: "image/png" });
    }
    ctx.clearRect(0, 0, width, height);
  }

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();

  for (const quality of [0.85, 0.72, 0.6, 0.45]) {
    const blob = await canvasBlob(canvas, "image/jpeg", quality);
    if (blob && blob.size <= MAX_UPLOAD_BYTES) {
      return new File([blob], "nota.jpg", { type: "image/jpeg" });
    }
  }

  throw new Error("pesada");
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
