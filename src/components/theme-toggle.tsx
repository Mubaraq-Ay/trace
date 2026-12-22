"use client";

import { useEffect, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Moon02Icon, Sun01Icon } from "@hugeicons/core-free-icons";

const themeKey = "trace-theme";

export function ThemeToggle() {
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    setIsDark(document.documentElement.dataset.theme !== "light");
  }, []);

  function toggleTheme() {
    const theme = isDark ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    setIsDark(!isDark);
    try {
      localStorage.setItem(themeKey, theme);
    } catch {
      // The current page still supports switching when storage is unavailable.
    }
  }

  return (
    <button type="button" className="theme-toggle" aria-label="Dark mode" aria-pressed={isDark} onClick={toggleTheme}>
      <HugeiconsIcon icon={isDark ? Moon02Icon : Sun01Icon} size={17} aria-hidden="true" />
    </button>
  );
}
