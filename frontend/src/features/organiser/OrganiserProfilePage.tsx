/**
 * Organiser profile management page rendered at `/organiser/profile`.
 */

import { Building2 } from 'lucide-react';
import * as React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ErrorAlert, SuccessAlert } from '@/components/ui/feedback';
import { Input, Label, Textarea } from '@/components/ui/form-controls';
import { useAuth } from '@/features/auth/useAuth';
import { getErrorMessage } from '@/lib/apiClient';
import { upsertOrganiserProfileApi } from './api';

/** Organiser profile editor for organisation name, bio, website, contact email, and logo URL. */
export function OrganiserProfilePage() {
  const { organiserProfile, user, applySession } = useAuth();

  const [organisationName, setOrganisationName] = React.useState(
    organiserProfile?.organisationName ?? '',
  );
  const [bio, setBio] = React.useState(organiserProfile?.bio ?? '');
  const [websiteUrl, setWebsiteUrl] = React.useState(organiserProfile?.websiteUrl ?? '');
  const [contactEmail, setContactEmail] = React.useState(
    organiserProfile?.contactEmail ?? user?.email ?? '',
  );
  const [logoUrl, setLogoUrl] = React.useState(organiserProfile?.logoUrl ?? '');
  const [saving, setSaving] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  React.useEffect(() => {
    if (organiserProfile) {
      setOrganisationName(organiserProfile.organisationName);
      setBio(organiserProfile.bio ?? '');
      setWebsiteUrl(organiserProfile.websiteUrl ?? '');
      setContactEmail(organiserProfile.contactEmail ?? '');
      setLogoUrl(organiserProfile.logoUrl ?? '');
    }
  }, [organiserProfile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      const updated = await upsertOrganiserProfileApi({
        organisationName: organisationName.trim(),
        bio: bio.trim() || null,
        websiteUrl: websiteUrl.trim() || null,
        contactEmail: contactEmail.trim() || null,
        logoUrl: logoUrl.trim() || null,
      });
      applySession(updated);
      setFeedback({ type: 'success', text: 'Organiser profile saved.' });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: getErrorMessage(error, 'Could not save organiser profile.'),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-bold text-foreground">Organiser Profile</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Shown publicly on your event listings and organiser page.
          </p>
        </div>
        {user ? (
          <Button asChild variant="outline" size="sm">
            <Link to={`/organisers/${user.id}`}>View Public Page</Link>
          </Button>
        ) : null}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Building2 className="size-5 text-primary" />
            Organisation Details
          </CardTitle>
          <CardDescription>
            Keep your brand name, bio, and contact links up to date.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {feedback ? (
            feedback.type === 'success' ? (
              <SuccessAlert message={feedback.text} className="mb-4" />
            ) : (
              <ErrorAlert message={feedback.text} className="mb-4" />
            )
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="org-name">Organisation name *</Label>
              <Input
                id="org-name"
                value={organisationName}
                onChange={(e) => setOrganisationName(e.target.value)}
                required
                minLength={2}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="org-bio">Bio</Label>
              <Textarea
                id="org-bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Describe your mission and the types of events you produce..."
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="org-email">Public contact email</Label>
                <Input
                  id="org-email"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="hello@organisation.com"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="org-website">Website URL</Label>
                <Input
                  id="org-website"
                  type="url"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="https://example.com"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="org-logo">Logo URL (optional)</Label>
              <Input
                id="org-logo"
                type="url"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="https://example.com/logo.png"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : 'Save Profile'}
              </Button>
              <Button asChild variant="outline">
                <Link to="/organiser">Back to Dashboard</Link>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
