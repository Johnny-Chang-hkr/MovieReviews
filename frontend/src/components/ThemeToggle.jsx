import { MoonIcon, SunIcon } from "lucide-react";
import { useState } from "react";

const LIGHT = "lemonade";
const DARK = "dim";

const ThemeToggle = () => {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme || LIGHT);

  const toggle = () => {
    const next = theme === DARK ? LIGHT : DARK;
    document.documentElement.dataset.theme = next;
    localStorage.setItem("theme", next);
    setTheme(next);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      className="btn btn-ghost btn-circle"
      aria-label={theme === DARK ? "Switch to light mode" : "Switch to dark mode"}
    >
      {theme === DARK ? <SunIcon className="size-5" /> : <MoonIcon className="size-5" />}
    </button>
  );
};

export default ThemeToggle;
