import { HttpClient } from '@angular/common/http';
import { computed, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { API_URL } from '../api';
import { Activity } from '../models';
import { safeStorage } from '../utils';
import { AuthService } from './auth.service';

const SEEN_KEY = 'nexus.activity.seen';

/** Activity feed from the API. Entries are written server-side by each mutation; "seen" is per browser. */
@Injectable({ providedIn: 'root' })
export class ActivityService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly storage = safeStorage();
  private readonly state = signal<Activity[]>([]);
  private readonly lastSeen = signal<string>(this.storage.get<string>(SEEN_KEY) ?? '');

  readonly items = this.state.asReadonly();
  readonly unread = computed(() => this.state().filter((a) => a.timestamp > this.lastSeen()).length);

  constructor() {
    effect(() => this.storage.set(SEEN_KEY, this.lastSeen()));
    effect(() => {
      const authed = this.auth.isAuthenticated();
      untracked(() => (authed ? this.refresh() : this.state.set([])));
    });
  }

  refresh(): void {
    // Background refresh: a failure here is not worth interrupting the user for.
    this.http.get<Activity[]>(`${API_URL}/activity`).subscribe({ next: (list) => this.state.set(list), error: () => {} });
  }

  markAllSeen(): void {
    this.lastSeen.set(new Date().toISOString());
  }
}
