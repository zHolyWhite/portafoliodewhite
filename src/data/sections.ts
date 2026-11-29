export interface Section {
  href: string;
  label: string;
}

export const sections: Section[] = [
  { href: "#about", label: "About Me" },
  { href: "#projects", label: "Projects" },
  { href: "#work", label: "Work" },
  { href: "#extra", label: "Extra" },
  { href: "/blog", label: "Blog" },
  { href: "/links", label: "Links" },
  { href: "/contactos", label: "Contactos" },
];