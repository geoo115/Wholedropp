export function isPWAInstalled(): boolean {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(display-mode: standalone)').matches;
}

export function getPWADisplayMode(): 'browser' | 'standalone' | 'twa' {
    if (typeof window === 'undefined') return 'browser';
    if (document.referrer.startsWith('android-app://')) return 'twa';
    if (isPWAInstalled()) return 'standalone';
    return 'browser';
}

export function trackPWAInstall() {
    if (typeof window === 'undefined') return;

    window.addEventListener('appinstalled', () => {
        localStorage.setItem('pwa-installed', 'true');
        // Analytics call would go here
        console.log('PWA Installed');
    });
}
