import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "mct_theme";
const META_COLORS = { light: "#f3ecdd", dark: "#181512" };

const systemTheme = () =>
  window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";

const storedTheme = () => {
  try {
    const t = localStorage.getItem(STORAGE_KEY);
    return t === "dark" || t === "light" ? t : null;
  } catch {
    return null;
  }
};

const applyTheme = (theme) => {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", META_COLORS[theme]);
};

// Light/dark theme. An explicit choice is remembered; until one is made,
// the site follows the OS setting (and keeps following it if it changes).
export default function useTheme() {
  const [theme, setTheme] = useState(
    () => document.documentElement.dataset.theme || storedTheme() || systemTheme()
  );

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!mq) return;
    const onChange = (e) => {
      if (!storedTheme()) setTheme(e.matches ? "dark" : "light");
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const toggleTheme = useCallback(() => {
    const root = document.documentElement;
    root.classList.add("theme-switching");
    setTheme((current) => {
      const next = current === "dark" ? "light" : "dark";
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        /* private mode etc. — still toggles for this visit */
      }
      return next;
    });
    window.setTimeout(() => root.classList.remove("theme-switching"), 300);
  }, []);

  return { theme, toggleTheme };
}
