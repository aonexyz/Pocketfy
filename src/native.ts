// Android (Capacitor) e je web API gulo kaj kore na, shegulo native diye replace kora holo.
import '@fontsource/plus-jakarta-sans/400.css';
import '@fontsource/plus-jakarta-sans/500.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import '@fontsource/plus-jakarta-sans/800.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/600.css';
import '@fontsource/jetbrains-mono/700.css';
import '@fontsource/jetbrains-mono/800.css';
import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { registerPlugin } from '@capacitor/core';

export const shareMode = { on: false };

export const PocketfyFiles = registerPlugin<{
  saveFile(o: { name: string; data: string }): Promise<void>;
  pickFile(): Promise<{ text: string }>;
  openUrl(o: { url: string }): Promise<void>;
}>('PocketfyFiles');
import { LocalNotifications } from '@capacitor/local-notifications';
import { BiometricAuth } from '@aparajita/capacitor-biometric-auth';
import { Printer } from '@capgo/capacitor-printer';

function toBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function setupDownloads() {
  const blobs = new Map<string, Blob>();
  const createUrl = URL.createObjectURL.bind(URL);
  URL.createObjectURL = (obj: Blob | MediaSource) => {
    const url = createUrl(obj);
    if (obj instanceof Blob) blobs.set(url, obj);
    return url;
  };

  const click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    const name = this.getAttribute('download');
    const blob = blobs.get(this.href);
    if (!name || !blob) return click.call(this);
    blobs.delete(this.href);
    void (async () => {
      try {
        const wantShare = shareMode.on;
        shareMode.on = false;
        if (!wantShare && name.toLowerCase().endsWith('.json')) {
          try {
            await PocketfyFiles.saveFile({ name, data: await blob.text() });
            return;
          } catch (err) {
            if (String((err as Error)?.message || err).includes('cancelled')) return;
          }
        }
        const file = await Filesystem.writeFile({
          path: name,
          data: await toBase64(blob),
          directory: Directory.Cache,
        });
        await Share.share({ title: name, files: [file.uri] });
      } catch (err) {
        console.warn('File share cancelled or failed', err);
      }
    })();
  };
}

function setupShare() {
  Object.defineProperty(navigator, 'share', {
    configurable: true,
    value: async (data: ShareData) => {
      await Share.share({ title: data.title, text: data.text, url: data.url });
    },
  });
}

function setupNotifications() {
  let id = Date.now() % 1000000;
  class NativeNotification {
    static permission: NotificationPermission = 'default';
    static async requestPermission() {
      const res = await LocalNotifications.requestPermissions();
      NativeNotification.permission = res.display === 'granted' ? 'granted' : 'denied';
      return NativeNotification.permission;
    }
    constructor(title: string, options?: NotificationOptions) {
      void LocalNotifications.schedule({
        notifications: [{ id: ++id, title, body: options?.body ?? '' }],
      });
    }
  }
  Object.defineProperty(window, 'Notification', {
    configurable: true,
    value: NativeNotification,
  });
  void NativeNotification.requestPermission();
}

function setupBiometric() {
  window.AndroidBiometric = {
    isAvailable: async () => (await BiometricAuth.checkBiometry()).isAvailable,
    authenticate: async (reason?: string) => {
      try {
        await BiometricAuth.authenticate({
          reason,
          androidTitle: 'Pocketfy',
          cancelTitle: 'Cancel',
        });
        return true;
      } catch {
        return false;
      }
    },
  };
}

if (Capacitor.isNativePlatform()) {
  setupDownloads();
  setupShare();
  setupNotifications();
  setupBiometric();
  window.print = () => {
    void Printer.printWebView({ name: 'Pocketfy Report' });
  };
}
