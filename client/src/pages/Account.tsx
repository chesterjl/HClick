
import { useState } from 'react';
import { CalendarBlankIcon, EnvelopeSimpleIcon, KeyIcon, PencilIcon, PhoneIcon, SignOutIcon, type Icon } from '@phosphor-icons/react';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import ChangePasswordModal from '../components/account/ChangePasswordModal';
import EditProfileModal from '../components/account/EditProfileModal';
import PageHeader from '../components/ui/PageHeader';
import { useAuth } from '../context/AuthContext';
import { cn } from '../utils/cn';
import { formatDate } from '../utils/format';

export default function Account() {
  const { user, logout } = useAuth();
  const [editOpen, setEditOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);

  if (!user) return null;

  const tiles: { label: string; value: string; icon: Icon; wide?: boolean }[] = [
    { label: 'Email', value: user.email, icon: EnvelopeSimpleIcon, wide: true },
    { label: 'Phone', value: user.phone || '-', icon: PhoneIcon },
    { label: 'Member since', value: formatDate(user.createdAt), icon: CalendarBlankIcon },
  ];

  return (
    <>
      <PageHeader title="Account" description="Your profile details." />
      <Card className="max-w-2xl">
        <div className="flex items-center gap-4">
          <span className="grid size-14 shrink-0 place-items-center rounded-full bg-primary-soft text-xl font-semibold text-primary">
            {user.name.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-lg font-semibold">{user.name}</h2>
            <Badge tone="info" className="mt-1 capitalize">{user.role}</Badge>
          </div>
          <Button variant="secondary" onClick={logout}>
            <SignOutIcon className="h-4 w-4 shrink-0" /> <span className="hidden sm:inline">Log out</span>
          </Button>
        </div>

        <dl className="mt-5 grid gap-3 sm:grid-cols-2">
          {tiles.map(({ label, value, icon: TileIcon, wide }) => (
            <div key={label} className={cn('flex items-center gap-3 rounded-lg bg-canvas p-3', wide && 'sm:col-span-2')}>
              <TileIcon className="size-5 shrink-0 text-ink-muted" />
              <div className="min-w-0">
                <dt className="text-xs text-ink-muted">{label}</dt>
                <dd className="truncate text-sm font-medium">{value}</dd>
              </div>
            </div>
          ))}
        </dl>

        <div className="mt-5 flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setEditOpen(true)}>
            <PencilIcon className="h-4 w-4 shrink-0" /> Edit profile
          </Button>
          <Button variant="secondary" onClick={() => setPasswordOpen(true)}>
            <KeyIcon className="h-4 w-4 shrink-0" /> Change password
          </Button>
        </div>
      </Card>

      <EditProfileModal open={editOpen} onClose={() => setEditOpen(false)} />
      <ChangePasswordModal open={passwordOpen} onClose={() => setPasswordOpen(false)} />
    </>
  );
}
