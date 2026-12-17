/**
 * 404 Not Found recovery page.
 */

import { Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

/** Clean 404 fallback screen rendered for unmatched routes. */
export function NotFoundPage() {
  return (
    <section className="mx-auto flex max-w-lg flex-col items-center justify-center px-4 py-20 text-center">
      <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <Compass className="size-7" />
      </div>
      <h1 className="mt-5 font-serif text-3xl font-bold text-foreground">Page not found</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        The event or page you are looking for does not exist or may have been moved.
      </p>
      <Button asChild className="mt-6">
        <Link to="/">Back to Event Discovery</Link>
      </Button>
    </section>
  );
}
