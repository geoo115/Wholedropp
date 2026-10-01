import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

export const isNative = Capacitor.isNativePlatform();
export const platform = Capacitor.getPlatform();

export const haptics = {
    impact: async (style: ImpactStyle = ImpactStyle.Light) => {
        if (isNative) {
            try {
                await Haptics.impact({ style });
            } catch (e) {
                console.error('Haptics error', e);
            }
        }
    },
    notification: async (type: 'success' | 'warning' | 'error') => {
        if (isNative) {
            try {
                await Haptics.notification({ type: type as any });
            } catch (e) {
                console.error('Haptics error', e);
            }
        }
    },
    vibrate: async () => {
        if (isNative) {
            try {
                await Haptics.vibrate();
            } catch (e) {
                console.error('Haptics error', e);
            }
        }
    }
};
