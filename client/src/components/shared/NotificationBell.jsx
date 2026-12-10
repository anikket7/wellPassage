import { Bell } from 'lucide-react';
import { Link } from 'react-router-dom';

export function NotificationBell({ unreadCount = 0, to = '#' }) {
  return (
    <Link
      to={to}
      aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
      className="relative inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-md border border-line bg-surface-elevated text-ink hover:bg-surface-muted transition-colors"
    >
      <Bell className="h-4 w-4" aria-hidden="true" />
      {unreadCount > 0 ? (
        <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-700 px-1 font-mono text-[10px] font-bold text-white">
          {unreadCount > 9 ? '9+' : unreadCount}
        </span>
      ) : null}
    </Link>
  );
}

export default NotificationBell;
