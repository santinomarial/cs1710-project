import { useEffect } from "react";

// Scrolling moves the page under a still pointer without a leave event, so a hover
// preview could stick to whatever slid beneath it. Clear it whenever the page scrolls.
export function useClearOnScroll(clear) {
  useEffect(() => {
    const onScroll = () => clear();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [clear]);
}
