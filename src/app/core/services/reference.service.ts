import { HttpClient } from '@angular/common/http';
import { computed, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { API_URL } from '../api';
import { AuthService } from './auth.service';

export interface CompanyProfile {
  name: string;
  addressLine1: string;
  addressLine2: string;
  email: string;
}

export interface ReferenceData {
  company: CompanyProfile;
  team: string[];
  countries: string[];
}

/** Lookup lists (team, countries) and the company profile, loaded from the database via the API. */
@Injectable({ providedIn: 'root' })
export class ReferenceService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly state = signal<ReferenceData | null>(null);

  readonly loaded = computed(() => this.state() !== null);
  readonly company = computed(() => this.state()?.company ?? null);
  readonly team = computed(() => this.state()?.team ?? []);
  readonly countries = computed(() => this.state()?.countries ?? []);

  constructor() {
    effect(() => {
      const authed = this.auth.isAuthenticated();
      untracked(() => (authed ? this.load() : this.state.set(null)));
    });
  }

  load(): void {
    this.http.get<ReferenceData>(`${API_URL}/reference`).subscribe({ next: (d) => this.state.set(d), error: () => {} });
  }

  /** Options for a select, keeping `current` visible even if it was removed from the list in the database. */
  static withCurrent(options: string[], current: string | null | undefined): string[] {
    return current && !options.includes(current) ? [current, ...options] : options;
  }
}
