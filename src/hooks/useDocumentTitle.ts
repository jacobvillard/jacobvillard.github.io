import { useEffect } from "react";

const BASE = "Jacob Villard — Games Programmer";

/** Sets the tab title per route ("Page · Jacob Villard — Games Programmer"). */
export function useDocumentTitle(title: string | null) {
  useEffect(() => {
    document.title = title ? `${title} · ${BASE}` : BASE;
  }, [title]);
}
