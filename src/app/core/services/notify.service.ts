import { inject, Injectable } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Observable } from 'rxjs';
import { ConfirmDialogComponent, ConfirmDialogData } from '../../shared/confirm-dialog.component';

@Injectable({ providedIn: 'root' })
export class NotifyService {
  private readonly snack = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);

  success(message: string, action = 'OK'): void {
    this.snack.open(message, action, { duration: 3000 });
  }

  error(message: string): void {
    this.snack.open(message, 'Dismiss', { duration: 5000 });
  }

  confirm(data: ConfirmDialogData): Observable<boolean | undefined> {
    return this.dialog.open(ConfirmDialogComponent, { data, width: '420px', autoFocus: false }).afterClosed();
  }
}
