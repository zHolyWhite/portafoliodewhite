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