import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ReactiveFormsModule,
  FormBuilder,
  FormGroup,
  Validators,
} from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
  ],
  template: `
    <div class="login-page">
      <div class="login-shell">
        <!-- Left Brand Panel -->
        <div class="brand-panel">
          <div class="brand-top">
            <div class="brand-badge">
              <mat-icon>storefront</mat-icon>
            </div>
            <span class="brand-tag">Operations Suite</span>
          </div>

          <div class="brand-copy">
            <h1>Retail IMS</h1>
            <p>
              Streamline inventory tracking, supplier deliveries, point-of-sale checkout,
              and operational reporting in one unified workspace.
            </p>
          </div>

          <div class="feature-list">
            <div class="feature-item">
              <div class="feature-icon"><mat-icon>inventory_2</mat-icon></div>
              <div>
                <strong>Real-Time Stock Control</strong>
                <span>Automated stock updates &amp; low-stock alerts</span>
              </div>
            </div>
            <div class="feature-item">
              <div class="feature-icon"><mat-icon>point_of_sale</mat-icon></div>
              <div>
                <strong>Fast POS &amp; Receipts</strong>
                <span>Instant checkout with printable receipts</span>
              </div>
            </div>
            <div class="feature-item">
              <div class="feature-icon"><mat-icon>verified_user</mat-icon></div>
              <div>
                <strong>Role-Based Security</strong>
                <span>Dedicated views for Admin, Cashier &amp; Inventory</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Right Sign-In Form Panel -->
        <div class="form-panel">
          <div class="form-header">
            <h2>Welcome back</h2>
            <p>Sign in with your staff credentials to continue.</p>
          </div>

          @if (errorMessage()) {
            <div class="ims-banner error" role="alert">
              <mat-icon>error_outline</mat-icon>
              <span>{{ errorMessage() }}</span>
            </div>
          }

          <form [formGroup]="loginForm" (ngSubmit)="onSubmit()" novalidate>
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Username</mat-label>
              <input
                matInput
                formControlName="username"
                autocomplete="username"
                placeholder="Enter your username"
                [attr.aria-label]="'Username'"
              />
              <mat-icon matPrefix>person_outline</mat-icon>
              @if (loginForm.get('username')?.touched && loginForm.get('username')?.hasError('required')) {
                <mat-error>Username is required</mat-error>
              }
            </mat-form-field>

            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Password</mat-label>
              <input
                matInput
                [type]="hidePassword() ? 'password' : 'text'"
                formControlName="password"
                autocomplete="current-password"
                placeholder="Enter your password"
                [attr.aria-label]="'Password'"
              />
              <mat-icon matPrefix>lock_outline</mat-icon>
              <button
                mat-icon-button
                matSuffix
                type="button"
                (click)="togglePasswordVisibility()"
                [attr.aria-label]="hidePassword() ? 'Show password' : 'Hide password'"
              >
                <mat-icon>{{ hidePassword() ? 'visibility_off' : 'visibility' }}</mat-icon>
              </button>
              @if (loginForm.get('password')?.touched && loginForm.get('password')?.hasError('required')) {
                <mat-error>Password is required</mat-error>
              }
            </mat-form-field>

            <button
              mat-raised-button
              color="primary"
              type="submit"
              class="full-width login-btn"
              [disabled]="loginForm.invalid || loading()"
            >
              @if (loading()) {
                <span class="btn-spinner-wrapper">
                  <mat-spinner diameter="18"></mat-spinner>
                  <span>Signing in…</span>
                </span>
              } @else {
                <span class="btn-spinner-wrapper">
                  <mat-icon>login</mat-icon>
                  <span>Sign In</span>
                </span>
              }
            </button>
          </form>

          <div class="form-footer">
            <span>Retail Inventory &amp; Sales Management System</span>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .login-page {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1.5rem;
      background: linear-gradient(135deg, #fffbf5 0%, #fff1e0 55%, #ffe4c4 100%);
    }

    .login-shell {
      width: 100%;
      max-width: 920px;
      display: grid;
      grid-template-columns: 1.05fr 1fr;
      background: #ffffff;
      border-radius: 20px;
      overflow: hidden;
      border: 1px solid #fed7aa;
      box-shadow: 0 24px 48px rgba(154, 52, 18, 0.12), 0 4px 12px rgba(15, 23, 42, 0.05);
    }

    .brand-panel {
      background: linear-gradient(155deg, #ea580c 0%, #c2410c 60%, #9a3412 100%);
      color: #ffffff;
      padding: 2.5rem;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 2rem;
    }

    .brand-top {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .brand-badge {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      background: rgba(255, 255, 255, 0.18);
      border: 1px solid rgba(255, 255, 255, 0.28);
      display: flex;
      align-items: center;
      justify-content: center;
      color: #ffffff;
    }

    .brand-badge mat-icon {
      font-size: 24px;
      width: 24px;
      height: 24px;
    }

    .brand-tag {
      font-size: 0.78rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #ffedd5;
    }

    .brand-copy h1 {
      margin: 0 0 0.75rem;
      font-size: 2rem;
      font-weight: 800;
      color: #ffffff;
      letter-spacing: -0.02em;
    }

    .brand-copy p {
      margin: 0;
      font-size: 0.925rem;
      line-height: 1.6;
      color: #ffedd5;
    }

    .feature-list {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }

    .feature-item {
      display: flex;
      align-items: center;
      gap: 12px;
      background: rgba(255, 255, 255, 0.1);
      border: 1px solid rgba(255, 255, 255, 0.15);
      border-radius: 12px;
      padding: 0.75rem 1rem;
    }

    .feature-icon {
      width: 36px;
      height: 36px;
      border-radius: 9px;
      background: rgba(255, 255, 255, 0.18);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .feature-icon mat-icon {
      font-size: 20px;
      width: 20px;
      height: 20px;
      color: #ffffff;
    }

    .feature-item strong {
      display: block;
      font-size: 0.85rem;
      color: #ffffff;
    }

    .feature-item span {
      display: block;
      font-size: 0.76rem;
      color: #fed7aa;
    }

    .form-panel {
      padding: 2.75rem 2.5rem;
      display: flex;
      flex-direction: column;
      justify-content: center;
      background: #ffffff;
    }

    .form-header {
      margin-bottom: 1.75rem;
    }

    .form-header h2 {
      margin: 0 0 0.35rem;
      font-size: 1.5rem;
      font-weight: 700;
      color: var(--ims-navy-900);
    }

    .form-header p {
      margin: 0;
      font-size: 0.9rem;
      color: var(--ims-text-muted);
    }

    .full-width {
      width: 100%;
    }

    mat-form-field {
      margin-bottom: 0.45rem;
    }

    .login-btn {
      margin-top: 0.75rem;
      height: 48px;
      font-size: 0.95rem;
    }

    .btn-spinner-wrapper {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
    }

    .form-footer {
      margin-top: 2rem;
      padding-top: 1rem;
      border-top: 1px solid var(--ims-border);
      text-align: center;
      font-size: 0.78rem;
      color: var(--ims-text-muted);
    }

    @media (max-width: 820px) {
      .login-shell {
        grid-template-columns: 1fr;
        max-width: 440px;
      }
      .brand-panel {
        padding: 1.75rem;
        gap: 1.25rem;
      }
      .feature-list {
        display: none;
      }
      .form-panel {
        padding: 2rem 1.75rem;
      }
    }
  `],
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);

  readonly loginForm: FormGroup = this.fb.group({
    username: ['', Validators.required],
    password: ['', Validators.required],
  });

  readonly errorMessage = signal<string | null>(null);
  readonly hidePassword = signal(true);
  readonly loading = this.authService.loading;

  togglePasswordVisibility(): void {
    this.hidePassword.update((v) => !v);
  }

  onSubmit(): void {
    if (this.loginForm.invalid) return;
    this.errorMessage.set(null);

    const { username, password } = this.loginForm.value as { username: string; password: string };

    this.authService.login({ username, password }).subscribe({
      error: (err: unknown) => {
        const httpErr = err as HttpErrorResponse;
        if (httpErr.status === 401 || httpErr.status === 403) {
          this.errorMessage.set('Invalid username or password. Please try again.');
        } else if (httpErr.status === 0) {
          this.errorMessage.set('Cannot connect to the server. Please check your network.');
        } else {
          const detail = (httpErr.error as { detail?: string })?.detail;
          this.errorMessage.set(detail ?? 'An unexpected error occurred. Please try again.');
        }
      },
    });
  }
}
