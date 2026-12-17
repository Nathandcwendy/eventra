/**
 * Root application shell for Eventra.
 * Initializes React Router; domain pages and protected route guards
 * will be added once Gate 5 (Frontend Architecture & UX) is approved.
 */

import { BrowserRouter, Route, Routes } from 'react-router-dom';

function InitializationShell() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 py-12 text-center">
      <div className="max-w-lg rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <span className="inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold tracking-wide text-indigo-700 uppercase">
          Gate 1 Foundation Ready
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900">Eventra</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Event Management and Ticket Booking System. Frontend tooling (Vite, React, TypeScript,
          Tailwind CSS, React Router, and Vitest) is initialized and ready for upcoming gates.
        </p>
      </div>
    </main>
  );
}

/**
 * Top-level React component mounted into #root.
 */
export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="*" element={<InitializationShell />} />
      </Routes>
    </BrowserRouter>
  );
}
