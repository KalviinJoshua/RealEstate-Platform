import { useEffect } from "react";

/**
 * Updates document.title for the active route and restores the prior title on unmount.
 */
export const useDocumentTitle = (title: string): void => {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = title;
    return () => {
      document.title = previousTitle;
    };
  }, [title]);
};
