/**
 * Frontend UI tests verifying Eventra's header navigation, discovery hero,
 * theme toggle, and client-side Zod login validation.
 */

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { App } from '@/app/App';
import { AuthProvider } from '@/features/auth/AuthContext';
import { LoginPage } from '@/features/auth/LoginPage';

vi.mock('@/features/events/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/events/api')>();
  return {
    ...actual,
    listCategoriesApi: vi.fn().mockResolvedValue([
      {
        id: 1,
        name: 'Technology',
        slug: 'technology',
        description: 'Tech talks',
        publishedEventCount: 2,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ]),
    listPublicEventsApi: vi.fn().mockResolvedValue({
      items: [],
      meta: { page: 1, limit: 9, total: 0, totalPages: 0 },
    }),
  };
});

describe('Eventra frontend UI tests', () => {
  it('renders the Eventra discovery shell, navigation, and theme toggle', async () => {
    render(<App />);

    expect(
      await screen.findByRole('heading', { name: /discover events worth showing up for/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /sign in/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /switch to dark mode/i })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: /technology/i })).toBeInTheDocument();
  });

  it('toggles dark mode class on documentElement', () => {
    document.documentElement.classList.remove('dark');
    render(<App />);

    const toggle = screen.getByRole('button', { name: /switch to dark mode/i });
    fireEvent.click(toggle);

    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  it('shows Zod validation messages on empty Login form submission', async () => {
    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <MemoryRouter initialEntries={['/login']}>
            <LoginPage />
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: /^sign in$/i }));

    expect(await screen.findByText(/please enter a valid email address/i)).toBeInTheDocument();
    expect(screen.getByText(/password is required/i)).toBeInTheDocument();
  });
});
