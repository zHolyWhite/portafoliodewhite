import { writable } from "svelte/store";

const SOCKET_URL = "wss://api.lanyard.rest/socket";
const RECONNECT_MS = 3000;

export const discordUserId = import.meta.env.PUBLIC_DISCORD_USER_ID?.trim() ?? "";
export const hasValidDiscordId = /^\d+$/.test(discordUserId);

export const lanyard = writable({
  loading: true,
  data: null,
  error: hasValidDiscordId ? "" : "A valid Discord user ID is required.",
});

let socket = null;
let heartbeat = 0;
let reconnectTimer = 0;
let subscribers = 0;

function setPresence(data) {
  if (!data) {
    lanyard.set({
      loading: false,
      data: null,
      error: "Discord presence is unavailable. Join the Lanyard server.",
    });
    return;
  }

  lanyard.set({ loading: false, data, error: "" });
}

function handleMessage(event) {
  let message;

  try {
    message = JSON.parse(event.data);
  } catch {
    return;
  }

  if (message.op === 1) {
    socket.send(JSON.stringify({ op: 2, d: { subscribe_to_id: discordUserId } }));

    window.clearInterval(heartbeat);

    if (message.d?.heartbeat_interval) {
      heartbeat = window.setInterval(() => {
        if (socket?.readyState === WebSocket.OPEN) {
          socket.send(JSON.stringify({ op: 3 }));
        }
      }, message.d.heartbeat_interval);
    }

    return;
  }

  if (message.op !== 0) return;

  if (message.t === "INIT_STATE") {
    setPresence(message.d?.[discordUserId] ?? message.d);
  } else if (message.t === "PRESENCE_UPDATE") {
    setPresence(message.d);
  }
}

function connect() {
  window.clearTimeout(reconnectTimer);

  socket = new WebSocket(SOCKET_URL);
  socket.onmessage = handleMessage;

  socket.onerror = () => {
    lanyard.update((state) => ({
      ...state,
      loading: false,
      error: "Discord presence is temporarily unavailable.",
    }));
  };

  socket.onclose = () => {
    window.clearInterval(heartbeat);
    socket = null;

    if (subscribers > 0) {
      reconnectTimer = window.setTimeout(connect, RECONNECT_MS);
    }
  };
}

function disconnect() {
  window.clearTimeout(reconnectTimer);
  window.clearInterval(heartbeat);

  if (socket) {
    socket.onclose = null;
    socket.onerror = null;
    socket.close();
    socket = null;
  }
}

export function useLanyard() {
  if (typeof window === "undefined" || !hasValidDiscordId) {
    return () => {};
  }

  subscribers += 1;

  if (!socket) connect();

  return () => {
    subscribers -= 1;
    if (subscribers <= 0) disconnect();
  };
}

export function discordAvatar(user, size = 128) {
  if (!user) return "";

  if (user.avatar) {
    const extension = user.avatar.startsWith("a_") ? "gif" : "png";
    return `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.${extension}?size=${size}`;
  }

  const index = Number((BigInt(user.id) >> 22n) % 6n);
  return `https://cdn.discordapp.com/embed/avatars/${index}.png`;
}
