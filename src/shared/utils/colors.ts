import { isValidColorName, isValidHSL, isValidRGB } from "is-valid-css-color";

// CSS keywords that let a token follow the host page (e.g. `inherit`, `currentColor`).
const HOST_COLOR_KEYWORDS = new Set(["inherit", "transparent", "currentcolor"]);

export const isValidColor = (color: string) => {
  return (
    HOST_COLOR_KEYWORDS.has(color.trim().toLowerCase()) ||
    isValidColorName(color) ||
    isValidHSL(color) ||
    isValidRGB(color)
  );
};
