import { computed, effect, Injectable, signal } from '@angular/core';
import { Activity } from '../models';
import { safeStorage, uid } from '../utils';

const KEY = 'nexus.activity';
const SEEN_KEY = 'nexus.activity.seen';

@Injectable({ providedIn: 'root' })
export class ActivityService {
  private readonly storage = safeStorage();
  private readonly state = signal<Activity[]>(this.storage.get<Activity[]>(KEY) ?? this.seed());
  private readonly lastSeen = signal<string>(this.storage.get<string>(SEEN_KEY) ?? '');

  readonly items = this.state.asReadonly();
  readonly unread = computed(() => this.state().filter((a) => a.timestamp > this.lastSeen()).length);

  constructor() {
    effect(() => this.storage.set(KEY, this.state()));
    effect(() => this.storage.set(SEEN_KEY, this.lastSeen()));
  }

  log(icon: string, message: string): void {
    const entry: Activity = { id: uid(), icon, message, timestamp: new Date().toISOString() };
    this.state.update((list) => [entry, ...list].slice(0, 50));
  }

  markAllSeen(): void {
    this.lastSeen.set(new Date().toISOString());
  }

  private seed(): Activity[] {
    const ago = (m: number) => new Date(Date.now() - m * 60000).toISOString();
    return [
      { id: uid(), icon: 'payments', message: 'Payment received from Brightline Studios', timestamp: ago(12) },
      { id: uid(), icon: 'person_add', message: 'New lead: Helix Biotech', timestamp: ago(95) },
      { id: uid(), icon: 'task_alt', message: 'Task “Renew SSL certificates” completed', timestamp: ago(240) },
      { id: uid(), icon: 'send', message: 'Invoice sent to Summit Ventures', timestamp: ago(60 * 26) },
    ];
  }
}
