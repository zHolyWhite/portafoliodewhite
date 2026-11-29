import { marked } from "marked";
import DOMPurify from "dompurify";
import { supabase } from "./supabase.js";

const POST_FIELDS = "id, slug, title, excerpt, cover_url, tags, published_at";

const longDate = new Intl.DateTimeFormat("es", { day: "numeric", month: "long", year: "numeric" });

export function postDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : longDate.format(date);
}

export function postHref(slug) {
  return import.meta.env.DEV ? `/blog/post?p=${encodeURIComponent(slug)}` : `/blog/${slug}`;
}

export function currentSlug() {
  const fromQuery = new URLSearchParams(location.search).get("p");
  if (fromQuery) return fromQuery;
  const last = location.pathname.replace(/\/+$/, "").split("/").pop() ?? "";
  return last === "post" ? "" : decodeURIComponent(last);
}

function need() {
  if (!supabase) throw new Error("sin supabase");
  return supabase;
}

export async function fetchPosts() {
  const { data, error } = await need()
    .from("posts")
    .select(POST_FIELDS)
    .eq("published", true)
    .order("published_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function fetchPost(slug) {
  const { data, error } = await need()
    .from("posts")
    .select(`${POST_FIELDS}, content`)
    .eq("slug", slug)
    .eq("published", true)
    .maybeSingle();
  if (error) throw error;
  return data;
}

async function ordered(table, fields) {
  const { data, error } = await need()
    .from(table)
    .select(fields)
    .eq("published", true)
    .order("position", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export const fetchLinks = () => ordered("links", "id, title, url, description, icon, image_url");
export const fetchContacts = () => ordered("contacts", "id, label, value, href, icon");

let hooked = false;

export function renderMarkdown(source) {
  if (!hooked) {
    DOMPurify.addHook("afterSanitizeAttributes", (node) => {
      if (node.tagName === "A" && /^https?:/i.test(node.getAttribute("href") ?? "")) {
        node.setAttribute("target", "_blank");
        node.setAttribute("rel", "noopener noreferrer");
      }
      if (node.tagName === "IMG") {
        node.setAttribute("loading", "lazy");
        node.setAttribute("decoding", "async");
      }
    });
    hooked = true;
  }

  const html = marked.parse(source ?? "", { gfm: true, breaks: true, async: false });
  return DOMPurify.sanitize(html, { FORBID_TAGS: ["style", "form", "input", "button"], FORBID_ATTR: ["style"] });
}

export function linkHost(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "mailto:" ? parsed.pathname : parsed.host.replace(/^www\./, "");
  } catch {
    return "";
  }
}
