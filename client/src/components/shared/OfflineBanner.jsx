import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export function OfflineBanner() {
  const [offline, setOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  useEffect(() => {
    const onOffline = () => setOffline(true);
    const onOnline = () => setOffline(false);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-center gap-2 border-b border-signal-800 bg-signal-700 px-4 py-2 text-xs font-medium text-white dark:bg-signal-800 dark:text-amber-100 no-print"
    >
      <WifiOff className="h-4 w-4" aria-hidden="true" />
      <span>You appear to be offline. Some features will pause until connectivity returns.</span>
    </div>
  );
}

export default OfflineBanner;
