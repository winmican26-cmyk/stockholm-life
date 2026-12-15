/**
 * Stockholm Life brand tokens. Single source for colors and identity shared
 * between the landing page and (from M3) the in-game phone shell.
 */
export const brand = {
  name: "Stockholm Life",
  domain: "stockholmlife.app",
  palette: {
    ink: "#071b26",
    deepSea: "#0d2b3a",
    harbour: "#14415a",
    frost: "#eaf4f7",
    mist: "#b8d4de",
    gold: "#f6b44c",
    coral: "#f26b5e",
    snow: "#ffffff",
  },
} as const;

export type Brand = typeof brand;
