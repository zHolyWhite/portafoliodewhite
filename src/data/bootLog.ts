export type BootStatus = "ok" | "warn" | "fail";

export interface BootLine {
  text: string;
  status?: BootStatus;
  delay?: number;
}

export const bootLog: BootLine[] = [
  { text: "[    0.000000] Linux version 6.12.0-zholy (white@portafolio) (gcc 14.2.0)" },
  { text: "[    0.000000] Command line: BOOT_IMAGE=/vmlinuz-zholy root=/dev/portafolio ro quiet" },
  { text: "[    0.004215] BIOS-e820: [mem 0x0000000000000000-0x000000000009fbff] usable" },
  { text: "[    0.118302] ACPI: Core revision 20240827" },
  { text: "[    0.231877] smpboot: CPU0: Cafe con leche @ 3.40GHz" },
  { text: "[    0.412093] Memory: 16384K/16384K available (sueño no incluido)" },
  { text: "[    0.689511] usb 1-1: new device found: teclado_mecanico" },
  { text: "[    0.902114] EXT4-fs (sda1): mounted filesystem with ordered data mode", delay: 180 },
  { text: "[    1.204771] systemd[1]: systemd 256 running in system mode" },
  { text: "Started Journal Service.", status: "ok" },
  { text: "Mounted /assets/fonts.", status: "ok" },
  { text: "Reached target Local File Systems.", status: "ok" },
  { text: "Started lanyard.service - Discord presence.", status: "ok" },
  { text: "Started github-sync.service - GitHub profile.", status: "ok" },
  { text: "spotify.service: depende de lo que este escuchando", status: "warn", delay: 220 },
  { text: "Started supabase.service - Contador de visitas.", status: "ok" },
  { text: "Started guestbook.service - Libro de visitas.", status: "ok" },
  { text: "Loaded minecraft-fonts.service.", status: "ok" },
  { text: "Failed to start sleep.service.", status: "fail", delay: 260 },
  { text: "Reached target Portfolio.", status: "ok" },
  { text: "         Starting zholywhite.service - Portafolio de White...", delay: 400 },
  { text: "Started zholywhite.service.", status: "ok" },
  { text: "" },
  { text: "portafolio login: white (automatic login)", delay: 300 },
];
