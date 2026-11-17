import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink, MatButtonModule, MatIconModule],
  template: `
    <div class="tw-min-h-screen d-flex flex-column align-items-center justify-content-center text-center p-4">
      <p class="tw-text-7xl tw-font-bold tw-bg-gradient-to-r tw-from-violet-600 tw-to-cyan-500 tw-bg-clip-text tw-text-transparent mb-2">404</p>
      <h1 class="tw-text-2xl tw-font-semibold mb-2">Page not found</h1>
      <p class="tw-text-on-surface-variant mb-4">The page you're looking for doesn't exist or was moved.</p>
      <a mat-flat-button routerLink="/dashboard"><mat-icon>home</mat-icon> Back to dashboard</a>
    </div>
  `,
})
export class NotFoundComponent {}
