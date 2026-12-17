/**
 * Vitest DOM test setup registering jest-dom matchers, automatic RTL cleanup,
 * and a no-op window.scrollTo stub for jsdom.
 */

import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

window.scrollTo = () => {};

afterEach(() => {
  cleanup();
});
