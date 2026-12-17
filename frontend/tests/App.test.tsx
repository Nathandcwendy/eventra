/**
 * Smoke test verifying the React + Vite + Vitest + React Router foundation renders cleanly.
 */

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../src/app/App';

describe('Frontend foundation smoke tests', () => {
  it('renders the Eventra initialization shell', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: /eventra/i })).toBeInTheDocument();
    expect(screen.getByText(/gate 1 foundation ready/i)).toBeInTheDocument();
  });
});
