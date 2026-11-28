export interface DecorationConfig {
  src: string;
  width: string;
  corner: "top-left" | "top-right" | "bottom-left" | "bottom-right";
  offsetX: string;
  offsetY: string;
  rotate?: string;
}

export const heroPin: DecorationConfig = {
  src: "/assets/icons/icon1.webp",
  width: "clamp(3rem, 5vw, 4.5rem)",
  corner: "top-right",
  offsetX: "-0.75rem",
  offsetY: "-1rem",
};

export const workStar: DecorationConfig = {
  src: "/assets/icons/icon6.webp",
  width: "clamp(4rem, 7vw, 6rem)",
  corner: "bottom-right",
  offsetX: "-1.6rem",
  offsetY: "-1.8rem",
  rotate: "14deg",
};

export const heroPsp: DecorationConfig = {
  src: "/assets/gifs/psp.gif",
  width: "clamp(6rem, 9vw, 8rem)",
  corner: "bottom-left",
  offsetX: "1.5rem",
  offsetY: "-1.6rem",
  rotate: "-8deg",
};

export const projectsConsole: DecorationConfig = {
  src: "/assets/gifs/ps1.gif",
  width: "clamp(10rem, 15vw, 13rem)",
  corner: "top-right",
  offsetX: "4.5rem",
  offsetY: "-4.35rem",
};

export const spotifyDisc: DecorationConfig = {
  src: "/assets/gifs/disco.gif",
  width: "clamp(5.5rem, 8vw, 7.5rem)",
  corner: "bottom-right",
  offsetX: "-2.5rem",
  offsetY: "-2.75rem",
};

export const leftDecoration = {
  src: "/assets/icons/icon3.webp",
  width: "clamp(12rem, 18vw, 20rem)",
  top: "0",
  offset: "0.75rem",
};