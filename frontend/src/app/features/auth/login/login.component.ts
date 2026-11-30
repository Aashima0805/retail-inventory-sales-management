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
    <div class="landing-page">
      <!-- Top Navigation Bar -->
      <header class="landing-nav">
        <div class="nav-inner">
          <div class="nav-brand">
            <div class="brand-badge">
              <mat-icon>storefront</mat-icon>
            </div>
            <div>
              <span class="brand-name">Retail IMS</span>
              <span class="brand-sub">Operations Suite</span>
            </div>
          </div>

          <button mat-raised-button color="primary" class="nav-signin-btn" (click)="openSignInModal()">
            <mat-icon>login</mat-icon>
            <span>Sign In</span>
          </button>
        </div>
      </header>

      <!-- Main Hero Section -->
      <main class="landing-main">
        <section class="hero-section">
          <div class="hero-pill">
            <span class="pill-dot"></span>
            <span>Retail Inventory &amp; Sales Management System</span>
          </div>

          <h1>Manage your store inventory, suppliers, and POS checkout in one place.</h1>
          <p class="hero-desc">
            A unified, role-based retail operations platform built for store managers,
            cashiers, and inventory staff &mdash; with real-time stock tracking, supplier
            receipts, printable sales invoices, and audit trails.
          </p>

          <div class="hero-actions">
            <button mat-raised-button color="primary" class="hero-cta" (click)="openSignInModal()">
              <mat-icon>login</mat-icon>
              <span>Sign In to Workspace</span>
            </button>
          </div>
        </section>

        <!-- Role Capabilities Grid -->
        <section class="roles-section">
          <div class="role-card">
            <div class="role-icon"><mat-icon>admin_panel_settings</mat-icon></div>
            <h3>Admin &amp; Manager</h3>
            <p>Manage product catalog, categories, suppliers, staff accounts, stock adjustments, and analytics reports.</p>
          </div>

          <div class="role-card">
            <div class="role-icon"><mat-icon>point_of_sale</mat-icon></div>
            <h3>Cashier POS</h3>
            <p>Search active products, build customer carts, complete checkout, and print or download official receipts.</p>
          </div>

          <div class="role-card">
            <div class="role-icon"><mat-icon>inventory_2</mat-icon></div>
            <h3>Inventory Staff</h3>
            <p>Monitor stock levels, act on low-stock alerts, record incoming supplier shipments, and review receipt history.</p>
          </div>
        </section>
      </main>

      <!-- Footer -->
      <footer class="landing-footer">
        <span>Retail Inventory &amp; Sales Management System</span>
      </footer>

      <!-- SIGN IN MODAL -->
      @if (showSignInModal()) {
        <div class="ims-modal-backdrop" (click)="closeSignInModal()">
          <div class="ims-modal sm sign-in-modal" (click)="$event.stopPropagation()">
            <div class="ims-modal-header">
              <div class="modal-brand">
                <div class="brand-badge sm">
                  <mat-icon>storefront</mat-icon>
                </div>
                <div>
                  <h2>Sign In</h2>
                  <p>Enter your staff credentials to continue</p>
                </div>
              </div>
              <button mat-icon-button type="button" (click)="closeSignInModal()" aria-label="Close sign in dialog">
                <mat-icon>close</mat-icon>
              </button>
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
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .landing-page {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      background: linear-gradient(160deg, #fffbf5 0%, #fff3e3 55%, #ffedd5 100%);
      color: var(--ims-navy-900);
    }

    .landing-nav {
      background: rgba(255, 255, 255, 0.88);
      backdrop-filter: blur(8px);
      border-bottom: 1px solid #fed7aa;
      position: sticky;
      top: 0;
      z-index: 20;
    }

    .nav-inner {
      max-width: 1160px;
      margin: 0 auto;
      padding: 0.875rem 1.5rem;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .nav-brand {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .brand-badge {
      width: 40px;
      height: 40px;
      border-radius: 10px;
      background: linear-gradient(135deg, #ea580c 0%, #f97316 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      color: #ffffff;
      box-shadow: 0 4px 10px rgba(234, 88, 12, 0.25);
    }

    .brand-badge.sm {
      width: 36px;
      height: 36px;
      border-radius: 9px;
    }

    .brand-name {
      display: block;
      font-family: var(--ims-font-display);
      font-size: 1.1rem;
      font-weight: 700;
      color: var(--ims-navy-900);
      line-height: 1.2;
    }

    .brand-sub {
      display: block;
      font-size: 0.72rem;
      font-weight: 600;
      color: #9a3412;
    }

    .nav-signin-btn {
      height: 40px;
      padding: 0 1.25rem !important;
    }

    .landing-main {
      flex: 1;
      max-width: 1160px;
      width: 100%;
      margin: 0 auto;
      padding: 4rem 1.5rem 3rem;
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 3.5rem;
    }

    .hero-section {
      max-width: 720px;
      margin: 0 auto;
      text-align: center;
    }

    .hero-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: #ffffff;
      border: 1px solid #fed7aa;
      color: #9a3412;
      padding: 6px 14px;
      border-radius: 9999px;
      font-size: 0.8rem;
      font-weight: 600;
      margin-bottom: 1.25rem;
      box-shadow: var(--ims-shadow-sm);
    }

    .pill-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #ea580c;
    }

    .hero-section h1 {
      margin: 0 0 1rem;
      font-size: clamp(1.9rem, 4vw, 2.75rem);
      font-weight: 800;
      line-height: 1.18;
      color: var(--ims-navy-900);
    }

    .hero-desc {
      margin: 0 auto 2rem;
      max-width: 600px;
      font-size: 1rem;
      line-height: 1.65;
      color: var(--ims-text-secondary);
    }

    .hero-actions {
      display: flex;
      justify-content: center;
    }

    .hero-cta {
      height: 50px;
      padding: 0 2rem !important;
      font-size: 1rem !important;
      box-shadow: 0 8px 20px rgba(234, 88, 12, 0.25) !important;
    }

    .roles-section {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      gap: 1.25rem;
    }

    .role-card {
      background: rgba(255, 255, 255, 0.92);
      border: 1px solid #fed7aa;
      border-radius: 16px;
      padding: 1.5rem;
      box-shadow: var(--ims-shadow-sm);
    }

    .role-icon {
      width: 44px;
      height: 44px;
      border-radius: 11px;
      background: #fff7ed;
      color: #ea580c;
      border: 1px solid #fed7aa;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 1rem;
    }

    .role-card h3 {
      margin: 0 0 0.4rem;
      font-size: 1.05rem;
      font-weight: 700;
    }

    .role-card p {
      margin: 0;
      font-size: 0.875rem;
      line-height: 1.55;
      color: var(--ims-text-secondary);
    }

    .landing-footer {
      text-align: center;
      padding: 1.25rem;
      font-size: 0.8rem;
      color: #9a3412;
      border-top: 1px solid rgba(254, 215, 170, 0.7);
    }

    .modal-brand {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .full-width {
      width: 100%;
    }

    mat-form-field {
      margin-bottom: 0.45rem;
    }

    .login-btn {
      margin-top: 0.75rem;
      height: 46px;
      font-size: 0.95rem;
    }

    .btn-spinner-wrapper {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
    }

    @media (max-width: 640px) {
      .landing-main {
        padding: 2.5rem 1rem 2rem;
        gap: 2.25rem;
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
  readonly showSignInModal = signal(false);
  readonly loading = this.authService.loading;

  openSignInModal(): void {
    this.errorMessage.set(null);
    this.showSignInModal.set(true);
  }

  closeSignInModal(): void {
    if (!this.loading()) {
      this.showSignInModal.set(false);
    }
  }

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
