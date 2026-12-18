import { isValidColorName, isValidHSL, isValidRGB } from "is-valid-css-color";

// Keywords that resolve where the token is used, so they follow the host page.
// `inherit` is deliberately NOT here: tokens live on :root, where it has no parent
// to inherit from and the property turns invalid.
const HOST_COLOR_KEYWORDS = new Set(["transparent", "currentcolor"]);

export const isValidColor = (color: string) => {
  return (
    HOST_COLOR_KEYWORDS.has(color.trim().toLowerCase()) ||
    isValidColorName(color) ||
    isValidHSL(color) ||
    isValidRGB(color)
  );
};
