import { useEffect } from "react";

export function useDevToolsProtection() {
  useEffect(() => {
    // Disable right-click context menu - ENABLED for Mobile View Testing
    // const handleContextMenu = (e: MouseEvent) => {
    //   e.preventDefault();
    //   return false;
    // };

    // Disable keyboard shortcuts for dev tools
    const handleKeyDown = (e: KeyboardEvent) => {
      // F12
      if (e.key === "F12") {
        e.preventDefault();
        return false;
      }
      // Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+Shift+C
      if (e.ctrlKey && e.shiftKey && ["I", "J", "C"].includes(e.key.toUpperCase())) {
        e.preventDefault();
        return false;
      }
      // Ctrl+U (view source)
      if (e.ctrlKey && e.key.toUpperCase() === "U") {
        e.preventDefault();
        return false;
      }
    };

    // document.addEventListener("contextmenu", handleContextMenu);
    document.addEventListener("keydown", handleKeyDown);

    // Disable text selection on the entire page
    document.body.style.userSelect = "none";

    return () => {
      // document.removeEventListener("contextmenu", handleContextMenu);
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.userSelect = "";
    };
  }, []);
}
