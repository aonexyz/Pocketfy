import { Capacitor } from '@capacitor/core';
import { APP_VERSION, GITHUB_REPO } from '../version';
import { PocketfyFiles } from '../native';

export interface UpdateInfo {
  version: string;
  notes: string;
  url: string;
}

export type UpdateResult =
  | { status: 'update'; info: UpdateInfo }
  | { status: 'latest'; version: string }
  | { status: 'error' };

const parse = (v: string) =>
  v
    .replace(/^v/i, '')
    .split('.')
    .map((n) => parseInt(n, 10) || 0);

export const isNewer = (remote: string, local: string) => {
  const a = parse(remote);
  const b = parse(local);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = a[i] || 0;
    const y = b[i] || 0;
    if (x > y) return true;
    if (x < y) return false;
  }
  return false;
};

const cleanNotes = (body: string) =>
  body
    .split('\n')
    .map((l) =>
      l
        .trim()
        .replace(/^#{1,6}\s*/, '')
        .replace(/\*\*(.*?)\*\*/g, '$1')
        .replace(/`/g, '')
        .replace(/\[(.*?)\]\(.*?\)/g, '$1')
        .replace(/^[*-]\s+/, '')
        .replace(/\s+by @\S+.*$/, '')
        .replace(/\s+in https?:\/\/\S+$/, '')
        .trim()
    )
    .filter(
      (l) =>
        l && !/^full changelog/i.test(l) && !/^what.?s changed/i.test(l)
    )
    .slice(0, 8)
    .join('\n');

export async function checkForUpdate(): Promise<UpdateResult> {
  try {
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 10000);
    const res = await fetch(
      `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`,
      { headers: { Accept: 'application/vnd.github+json' }, signal: ctrl.signal }
    );
    window.clearTimeout(timer);
    if (!res.ok) return { status: 'error' };
    const data = await res.json();
    const tag = String(data.tag_name || '');
    if (!tag) return { status: 'error' };
    if (!isNewer(tag, APP_VERSION)) {
      return { status: 'latest', version: APP_VERSION };
    }
    const asset = (data.assets || []).find((a: { name?: string }) =>
      String(a.name || '').toLowerCase().endsWith('.apk')
    );
    return {
      status: 'update',
      info: {
        version: tag.replace(/^v/i, ''),
        notes: cleanNotes(String(data.body || '')),
        url: asset?.browser_download_url || data.html_url,
      },
    };
  } catch {
    return { status: 'error' };
  }
}

export async function openExternal(url: string) {
  if (Capacitor.isNativePlatform()) {
    try {
      await PocketfyFiles.openUrl({ url });
      return;
    } catch {
      /* fall through */
    }
  }
  window.open(url, '_blank');
}

export const SHOW_UPDATE_EVENT = 'pocketfy:show-update';
