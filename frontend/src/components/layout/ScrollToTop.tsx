/**
 * Resets window scroll position to the top whenever the React Router pathname changes.
 */

import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/** Non-visual router helper mounted inside BrowserRouter. */
export function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);

  return null;
}
