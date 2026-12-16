export function isNativeAppShell(): boolean {
  if (typeof window === 'undefined') return false;
  const win = window as unknown as {
    Capacitor?: { isNativePlatform?: () => boolean };
    cordova?: unknown;
  };
  if (win.Capacitor?.isNativePlatform?.()) return true;
  if (win.cordova) return true;

  const protocol = window.location?.protocol ?? '';
  if (protocol === 'capacitor:' || protocol === 'ionic:' || protocol === 'app:') {
    return true;
  }

  if (
    typeof document !== 'undefined' &&
    document.referrer.startsWith('android-app://')
  ) {
    return true;
  }

  return false;
}

export function isMobileTouchDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent.toLowerCase();
  const isIOS =
    /iphone|ipad|ipod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /android/.test(ua);
  return isIOS || isAndroid || isNativeAppShell();
}

/**
 * Resolves backend API paths cleanly for Web/PWA/TWA (same-origin relative path)
 * and Capacitor iOS App Store / Android Play Store builds (via VITE_API_BASE_URL).
 */
export function apiUrl(path: string): string {
  const configuredBase = (
    import.meta.env.VITE_API_BASE_URL as string | undefined
  )?.trim();
  if (!configuredBase) {
    return path;
  }
  const normalizedBase = configuredBase.replace(/\/+$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${normalizedBase}${normalizedPath}`;
}

/**
 * Copies text reliably across desktop browsers, iOS Safari, Android Chrome,
 * and restricted WKWebView / Android WebView environments.
 */
export async function copyTextSafely(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy textarea selection copy for restricted WebViews
    }
  }

  if (typeof document === 'undefined') return false;
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const copied = document.execCommand('copy');
    document.body.removeChild(textarea);
    return copied;
  } catch {
    return false;
  }
}
