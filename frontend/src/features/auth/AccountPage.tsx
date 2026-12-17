/**
 * Account settings page rendered at `/account`.
 * Allows updating full name, changing password, and (for attendees) upgrading
 * to an organiser account by creating an organiser profile.
 */

import { Building2, KeyRound, User } from 'lucide-react';
import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ErrorAlert, SuccessAlert } from '@/components/ui/feedback';
import { Input, Label, Textarea } from '@/components/ui/form-controls';
import { updateMeApi } from '@/features/auth/api';
import { useAuth } from '@/features/auth/useAuth';
import { upsertOrganiserProfileApi } from '@/features/organiser/api';
import { getErrorMessage } from '@/lib/apiClient';

/** Authenticated account settings and attendee-to-organiser upgrade page. */
export function AccountPage() {
  const { user, applySession, refreshMe } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = React.useState(user?.fullName ?? '');
  const [currentPassword, setCurrentPassword] = React.useState('');
  const [newPassword, setNewPassword] = React.useState('');
  const [accountMessage, setAccountMessage] = React.useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [savingAccount, setSavingAccount] = React.useState(false);

  const [organisationName, setOrganisationName] = React.useState('');
  const [bio, setBio] = React.useState('');
  const [upgradeError, setUpgradeError] = React.useState<string | null>(null);
  const [upgrading, setUpgrading] = React.useState(false);

  React.useEffect(() => {
    if (user) {
      setFullName(user.fullName);
    }
  }, [user]);

  const handleUpdateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setAccountMessage(null);
    setSavingAccount(true);
    try {
      await updateMeApi({
        fullName: fullName.trim() || undefined,
        currentPassword: newPassword ? currentPassword : undefined,
        newPassword: newPassword || undefined,
      });
      await refreshMe();
      setCurrentPassword('');
      setNewPassword('');
      setAccountMessage({ type: 'success', text: 'Account settings updated successfully.' });
    } catch (error) {
      setAccountMessage({
        type: 'error',
        text: getErrorMessage(error, 'Failed to update account settings.'),
      });
    } finally {
      setSavingAccount(false);
    }
  };

  const handleBecomeOrganiser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpgradeError(null);
    if (organisationName.trim().length < 2) {
      setUpgradeError('Organisation name must be at least 2 characters.');
      return;
    }

    setUpgrading(true);
    try {
      const authPayload = await upsertOrganiserProfileApi({
        organisationName: organisationName.trim(),
        bio: bio.trim() || null,
        contactEmail: user?.email ?? null,
      });
      applySession(authPayload);
      navigate('/organiser');
    } catch (error) {
      setUpgradeError(getErrorMessage(error, 'Could not upgrade account to organiser.'));
    } finally {
      setUpgrading(false);
    }
  };

  if (!user) {
    return null;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-bold text-foreground">Account Settings</h1>
          <p className="mt-1 text-sm text-muted-foreground">{user.email}</p>
        </div>
        <Badge variant="accent" className="px-3 py-1 text-xs capitalize">
          {user.role}
        </Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <User className="size-5 text-primary" />
            Profile &amp; Password
          </CardTitle>
          <CardDescription>
            Update your display name or set a new password (leave password fields empty to keep your
            current one).
          </CardDescription>
        </CardHeader>
        <CardContent>
          {accountMessage ? (
            accountMessage.type === 'success' ? (
              <SuccessAlert message={accountMessage.text} className="mb-4" />
            ) : (
              <ErrorAlert message={accountMessage.text} className="mb-4" />
            )
          ) : null}

          <form onSubmit={handleUpdateAccount} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="acct-fullname">Full name</Label>
              <Input
                id="acct-fullname"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                minLength={2}
              />
            </div>

            <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="acct-cur-pw" className="flex items-center gap-1.5">
                  <KeyRound className="size-3.5" />
                  Current password
                </Label>
                <Input
                  id="acct-cur-pw"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Required if changing password"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="acct-new-pw">New password</Label>
                <Input
                  id="acct-new-pw"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 8 characters"
                />
              </div>
            </div>

            <Button type="submit" disabled={savingAccount}>
              {savingAccount ? 'Saving...' : 'Save Changes'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {user.role === 'attendee' ? (
        <Card className="border-primary/40">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-serif text-xl">
              <Building2 className="size-5 text-primary" />
              Become an Organiser
            </CardTitle>
            <CardDescription>
              Create your organiser profile to publish events, configure ticket tiers, and manage
              attendees—while still keeping your attendee bookings.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {upgradeError ? <ErrorAlert message={upgradeError} className="mb-4" /> : null}
            <form onSubmit={handleBecomeOrganiser} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="upgrade-org-name">Organisation name</Label>
                <Input
                  id="upgrade-org-name"
                  placeholder="e.g. Horizon Events Collective"
                  value={organisationName}
                  onChange={(e) => setOrganisationName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="upgrade-org-bio">Short bio (optional)</Label>
                <Textarea
                  id="upgrade-org-bio"
                  placeholder="Tell attendees what kinds of events you host..."
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={upgrading}>
                {upgrading ? 'Upgrading account...' : 'Create Organiser Profile'}
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
            <div>
              <p className="font-semibold text-foreground">Organiser Workspace</p>
              <p className="text-sm text-muted-foreground">
                Manage your organisation profile, events, ticket tiers, and attendee check-ins.
              </p>
            </div>
            <div className="flex gap-2">
              <Button asChild variant="outline" size="sm">
                <Link to="/organiser/profile">Edit Organiser Profile</Link>
              </Button>
              <Button asChild size="sm">
                <Link to="/organiser">Open Dashboard</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
