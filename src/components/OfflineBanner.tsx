import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';

export function OfflineBanner() {
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-950 sm:px-8"
    >
      <div className="mx-auto flex max-w-6xl items-center gap-2">
        <WifiOff className="h-4 w-4 shrink-0 text-amber-800" />
        <p className="leading-snug">
          <strong className="font-semibold">Offline mode:</strong> Mood tracking,
          reflection journals, saved books, and calming diversions remain available.
          AI check-in questions will resume once you reconnect.
        </p>
      </div>
    </div>
  );
}
