import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-unauthorized',
  standalone: true,
  imports: [CommonModule, MatCardModule, MatButtonModule, MatIconModule],
  template: `
    <div class="unauthorized-container">
      <mat-card class="unauthorized-card">
        <div class="icon-circle">
          <mat-icon>gpp_bad</mat-icon>
        </div>
        <h1>Access Denied</h1>
        <span class="ims-badge danger mb-3">403 &mdash; Forbidden</span>
        <p>You do not have permission to access the requested page or feature.</p>
        <p class="sub-note">Please contact your system administrator if you believe this is in error.</p>
        <div class="card-actions">
          <button mat-raised-button color="primary" (click)="goToDashboard()">
            <mat-icon>dashboard</mat-icon>
            <span>Back to Dashboard</span>
          </button>
        </div>
      </mat-card>
    </div>
  `,
  styles: [`
    .unauthorized-container {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 65vh;
      padding: 1.5rem;
    }
    .unauthorized-card {
      max-width: 440px;
      width: 100%;
      padding: 2rem !important;
      text-align: center;
    }
    .icon-circle {
      background: var(--ims-danger-soft);
      color: var(--ims-danger);
      border: 1px solid var(--ims-danger-border);
      border-radius: 14px;
      width: 56px;
      height: 56px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 1rem;
    }
    .icon-circle mat-icon {
      font-size: 30px;
      width: 30px;
      height: 30px;
    }
    h1 {
      margin: 0 0 0.5rem;
      font-size: 1.4rem;
      font-weight: 700;
    }
    p {
      margin: 0 0 0.5rem;
      color: var(--ims-text-secondary);
      font-size: 0.925rem;
    }
    .sub-note {
      color: var(--ims-text-muted);
      font-size: 0.85rem;
      margin-bottom: 1.5rem;
    }
    .card-actions {
      display: flex;
      justify-content: center;
    }
  `],
})
export class UnauthorizedComponent {
  private readonly authService = inject(AuthService);

  goToDashboard(): void {
    this.authService.navigateToDashboard();
  }
}
