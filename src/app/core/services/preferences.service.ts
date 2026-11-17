import { DOCUMENT } from '@angular/common';
import { effect, inject, Injectable, signal } from '@angular/core';
import { safeStorage } from '../utils';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface Preferences {
  theme: ThemeMode;
  compact: boolean;
  emailNotifications: boolean;
  paymentAlerts: boolean;
  weeklyDigest: boolean;
  currency: string;
}

const KEY = 'nexus.preferences';
const DEFAULTS: Preferences = {
  theme: 'system',
  compact: false,
  emailNotifications: true,
  paymentAlerts: true,
  weeklyDigest: false,
  currency: 'USD',
};

@Injectable({ providedIn: 'root' })
export class PreferencesService {
  private readonly doc = inject(DOCUMENT);
  private readonly storage = safeStorage();
  private readonly media = this.doc.defaultView?.matchMedia('(prefers-color-scheme: dark)');
  private readonly systemDark = signal(this.media?.matches ?? false);

  readonly prefs = signal<Preferences>({ ...DEFAULTS, ...(this.storage.get<Preferences>(KEY) ?? {}) });

  constructor() {
    this.media?.addEventListener('change', (e) => this.systemDark.set(e.matches));

    effect(() => {
      const p = this.prefs();
      this.storage.set(KEY, p);
      const dark = p.theme === 'dark' || (p.theme === 'system' && this.systemDark());
      const html = this.doc.documentElement;
      html.classList.toggle('dark', dark); // Tailwind + Material (color-scheme)
      html.setAttribute('data-bs-theme', dark ? 'dark' : 'light'); // Bootstrap 5.3
      html.classList.toggle('density-compact', p.compact);
    });
  }

  isDark(): boolean {
    const t = this.prefs().theme;
    return t === 'dark' || (t === 'system' && this.systemDark());
  }

  set<K extends keyof Preferences>(key: K, value: Preferences[K]): void {
    this.prefs.update((p) => ({ ...p, [key]: value }));
  }

  toggleTheme(): void {
    this.set('theme', this.isDark() ? 'light' : 'dark');
  }
}
