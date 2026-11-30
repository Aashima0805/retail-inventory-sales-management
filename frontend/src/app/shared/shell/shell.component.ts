import { Component, inject, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { BreakpointObserver } from '@angular/cdk/layout';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { AuthService } from '../../core/services/auth.service';
import { UserRole } from '../../core/models/auth.models';

interface NavItem {
  label: string;
  icon: string;
  route: string;
  roles: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Admin Dashboard',     icon: 'dashboard',      route: '/admin/dashboard',     roles: ['ROLE_ADMIN', 'ADMIN'] },
  { label: 'Products & Categories', icon: 'inventory_2',  route: '/admin/products',      roles: ['ROLE_ADMIN', 'ADMIN'] },
  { label: 'Suppliers',           icon: 'local_shipping', route: '/admin/suppliers',     roles: ['ROLE_ADMIN', 'ADMIN'] },
  { label: 'Staff Accounts',      icon: 'people',         route: '/admin/staff',         roles: ['ROLE_ADMIN', 'ADMIN'] },
  { label: 'Reports',             icon: 'bar_chart',      route: '/admin/reports',        roles: ['ROLE_ADMIN', 'ADMIN'] },
  { label: 'Audit Logs',          icon: 'history',        route: '/admin/audit-logs',     roles: ['ROLE_ADMIN', 'ADMIN'] },
  { label: 'Stock Adjustment',    icon: 'tune',           route: '/admin/stock-adjustment', roles: ['ROLE_ADMIN', 'ADMIN'] },
  { label: 'Cashier Dashboard',   icon: 'dashboard',      route: '/cashier/dashboard',    roles: ['ROLE_CASHIER', 'CASHIER'] },
  { label: 'Point of Sale',       icon: 'point_of_sale',  route: '/cashier/pos',          roles: ['ROLE_CASHIER', 'CASHIER'] },
  { label: 'My Sales History',    icon: 'receipt_long',   route: '/cashier/history',      roles: ['ROLE_CASHIER', 'CASHIER'] },
  { label: 'Inventory Dashboard', icon: 'dashboard', route: '/inventory/dashboard', roles: ['ROLE_ADMIN', 'ADMIN', 'ROLE_INVENTORY_STAFF', 'INVENTORY_STAFF'] },
  { label: 'Stock Levels & Alerts', icon: 'inventory_2', route: '/inventory/stock', roles: ['ROLE_ADMIN', 'ADMIN', 'ROLE_INVENTORY_STAFF', 'INVENTORY_STAFF'] },
  { label: 'Receive Stock', icon: 'move_to_inbox', route: '/inventory/receive', roles: ['ROLE_ADMIN', 'ADMIN', 'ROLE_INVENTORY_STAFF', 'INVENTORY_STAFF'] },
  { label: 'Receipt History', icon: 'receipt_long', route: '/inventory/receipts', roles: ['ROLE_ADMIN', 'ADMIN', 'ROLE_INVENTORY_STAFF', 'INVENTORY_STAFF'] },
];

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatSidenavModule,
    MatToolbarModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
    MatMenuModule,
    MatDividerModule,
    MatTooltipModule,
    MatProgressBarModule,
  ],
  template: `
    <mat-sidenav-container class="sidenav-container">
      <!-- Sidebar -->
      <mat-sidenav
        #drawer
        [mode]="isMobile() ? 'over' : 'side'"
        [opened]="!isMobile()"
        class="sidenav"
        role="navigation"
      >
        <!-- Brand -->
        <div class="brand">
          <div class="brand-mark">
            <mat-icon>storefront</mat-icon>
          </div>
          <div class="brand-text">
            <span class="brand-name">Retail IMS</span>
            <span class="brand-sub">Operations Suite</span>
          </div>
        </div>

        <div class="nav-section-label">Navigation</div>

        <!-- Navigation -->
        <mat-nav-list class="nav-list">
          @for (item of visibleNavItems(); track item.route) {
            <a
              mat-list-item
              [routerLink]="item.route"
              routerLinkActive="active-link"
              [matTooltip]="item.label"
              matTooltipPosition="right"
              (click)="isMobile() && drawer.close()"
            >
              <mat-icon matListItemIcon>{{ item.icon }}</mat-icon>
              <span matListItemTitle>{{ item.label }}</span>
            </a>
          }
        </mat-nav-list>

        <!-- Sidebar footer: user chip -->
        <div class="sidenav-footer">
          <div class="user-chip">
            <div class="user-avatar">
              <mat-icon>person</mat-icon>
            </div>
            <div class="user-info">
              <span class="user-name">{{ currentUser()?.fullName ?? currentUser()?.username }}</span>
              <span class="user-role">{{ roleLabel() }}</span>
            </div>
          </div>
        </div>
      </mat-sidenav>

      <!-- Main content area -->
      <mat-sidenav-content class="sidenav-content">
        <!-- Top toolbar -->
        <header class="top-toolbar no-print">
          <div class="toolbar-left">
            @if (isMobile()) {
              <button mat-icon-button (click)="drawer.toggle()" aria-label="Toggle navigation menu">
                <mat-icon>menu</mat-icon>
              </button>
            }
            <div class="workspace-pill">
              <span class="status-dot"></span>
              <span>{{ roleLabel() }} Workspace</span>
            </div>
          </div>

          <div class="toolbar-right">
            <button mat-button [matMenuTriggerFor]="userMenu" class="user-menu-btn" aria-label="User menu">
              <div class="toolbar-avatar">
                <mat-icon>account_circle</mat-icon>
              </div>
              <span class="toolbar-username">{{ currentUser()?.fullName ?? currentUser()?.username }}</span>
              <mat-icon class="chevron-icon">expand_more</mat-icon>
            </button>

            <button
              mat-stroked-button
              class="logout-quick-btn"
              (click)="logout()"
              matTooltip="Sign Out"
            >
              <mat-icon>logout</mat-icon>
              <span class="logout-label">Sign Out</span>
            </button>

            <mat-menu #userMenu="matMenu">
              <div class="menu-user-info">
                <strong>{{ currentUser()?.fullName }}</strong>
                <small>&#64;{{ currentUser()?.username }}</small>
                <span class="role-badge">{{ roleLabel() }}</span>
              </div>
              <mat-divider></mat-divider>
              <button mat-menu-item (click)="logout()">
                <mat-icon>logout</mat-icon>
                <span>Sign Out</span>
              </button>
            </mat-menu>
          </div>
        </header>

        @if (loading()) {
          <mat-progress-bar mode="indeterminate" class="global-progress"></mat-progress-bar>
        }

        <!-- Page content -->
        <main class="main-content">
          <router-outlet></router-outlet>
        </main>
      </mat-sidenav-content>
    </mat-sidenav-container>
  `,
  styles: [`
    .sidenav-container {
      height: 100vh;
      background: var(--ims-bg);
    }

    .sidenav {
      width: 256px;
      background: linear-gradient(180deg, #fffbf5 0%, #fff1e0 100%);
      color: #0f172a;
      display: flex;
      flex-direction: column;
      border-right: 1px solid #fed7aa;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 20px 18px 16px;
      border-bottom: 1px solid #fed7aa;
    }

    .brand-mark {
      width: 38px;
      height: 38px;
      border-radius: 10px;
      background: linear-gradient(135deg, #ea580c 0%, #f97316 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      color: #ffffff;
      flex-shrink: 0;
      box-shadow: 0 2px 6px rgba(234, 88, 12, 0.25);
    }

    .brand-mark mat-icon {
      font-size: 22px;
      width: 22px;
      height: 22px;
    }

    .brand-text {
      display: flex;
      flex-direction: column;
      line-height: 1.2;
    }

    .brand-name {
      font-family: var(--ims-font-display);
      font-size: 1.05rem;
      font-weight: 700;
      color: #0f172a;
      letter-spacing: -0.01em;
    }

    .brand-sub {
      font-size: 0.72rem;
      color: #9a3412;
      font-weight: 600;
    }

    .nav-section-label {
      padding: 16px 18px 6px;
      font-size: 0.7rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #9a3412;
    }

    .nav-list {
      flex: 1;
      padding: 4px 10px 12px;
      overflow-y: auto;
    }

    a[mat-list-item] {
      --mdc-list-item-label-text-color: #1e293b;
      --mdc-list-item-hover-label-text-color: #0f172a;
      --mdc-list-item-focus-label-text-color: #0f172a;
      color: #1e293b !important;
      border-radius: 8px !important;
      margin-bottom: 3px;
      height: 42px !important;
      transition: background 0.15s ease, color 0.15s ease;
    }

    a[mat-list-item] ::ng-deep .mdc-list-item__primary-text {
      color: #1e293b !important;
      font-weight: 500;
      font-size: 0.875rem;
    }

    a[mat-list-item] mat-icon {
      color: #64748b !important;
      margin-right: 12px !important;
      font-size: 20px;
      width: 20px;
      height: 20px;
    }

    a[mat-list-item]:hover {
      background: rgba(234, 88, 12, 0.08) !important;
      color: #0f172a !important;
    }

    a[mat-list-item]:hover mat-icon {
      color: #ea580c !important;
    }

    a[mat-list-item].active-link {
      background: linear-gradient(90deg, rgba(234, 88, 12, 0.16) 0%, rgba(251, 146, 60, 0.12) 100%) !important;
      color: #9a3412 !important;
      box-shadow: inset 3px 0 0 #ea580c;
    }

    a[mat-list-item].active-link ::ng-deep .mdc-list-item__primary-text {
      color: #9a3412 !important;
      font-weight: 700;
    }

    a[mat-list-item].active-link mat-icon {
      color: #ea580c !important;
    }

    .sidenav-footer {
      margin-top: auto;
      padding: 12px;
      border-top: 1px solid #fed7aa;
      background: rgba(255, 237, 213, 0.55);
    }

    .user-chip {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 4px;
    }

    .user-avatar {
      width: 34px;
      height: 34px;
      border-radius: 8px;
      background: #ffffff;
      border: 1px solid #fdba74;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #ea580c;
      flex-shrink: 0;
    }

    .user-avatar mat-icon {
      font-size: 20px;
      width: 20px;
      height: 20px;
    }

    .user-info {
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .user-name {
      font-size: 0.85rem;
      font-weight: 700;
      color: #0f172a;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .user-role {
      font-size: 0.72rem;
      font-weight: 600;
      color: #9a3412;
    }

    .sidenav-content {
      display: flex;
      flex-direction: column;
      background: var(--ims-bg);
    }

    .top-toolbar {
      height: 60px;
      background: var(--ims-surface);
      border-bottom: 1px solid var(--ims-border);
      padding: 0 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      position: sticky;
      top: 0;
      z-index: 20;
    }

    .toolbar-left {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .workspace-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: var(--ims-surface-muted);
      border: 1px solid var(--ims-border);
      padding: 5px 12px;
      border-radius: 9999px;
      font-size: 0.8rem;
      font-weight: 600;
      color: var(--ims-navy-700);
    }

    .status-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #10b981;
    }

    .toolbar-right {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .user-menu-btn {
      height: 38px;
      padding: 0 10px !important;
      color: var(--ims-navy-800) !important;
    }

    .user-menu-btn ::ng-deep .mdc-button__label {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .toolbar-avatar {
      display: inline-flex;
      color: var(--ims-primary);
    }

    .toolbar-username {
      font-size: 0.875rem;
      font-weight: 600;
    }

    .chevron-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
      color: var(--ims-text-muted);
    }

    .logout-quick-btn {
      height: 36px;
      font-size: 0.825rem;
      color: var(--ims-navy-700) !important;
    }

    .global-progress {
      position: fixed;
      top: 60px;
      left: 0;
      right: 0;
      z-index: 30;
    }

    .main-content {
      padding: 24px;
      flex: 1;
      min-height: calc(100vh - 60px);
    }

    .menu-user-info {
      display: flex;
      flex-direction: column;
      padding: 12px 16px;
      gap: 3px;
      min-width: 190px;
    }

    .menu-user-info strong {
      font-size: 0.9rem;
      color: var(--ims-navy-900);
    }

    .menu-user-info small {
      font-size: 0.78rem;
      color: var(--ims-text-muted);
    }

    .role-badge {
      display: inline-block;
      align-self: flex-start;
      background: var(--ims-primary-soft);
      color: var(--ims-primary);
      border: 1px solid var(--ims-primary-border);
      border-radius: 9999px;
      padding: 2px 8px;
      font-size: 0.72rem;
      font-weight: 600;
      margin-top: 4px;
    }

    @media (max-width: 768px) {
      .top-toolbar {
        padding: 0 12px;
      }
      .toolbar-username, .logout-label {
        display: none;
      }
      .main-content {
        padding: 16px;
      }
    }
  `],
})
export class ShellComponent {
  private readonly authService = inject(AuthService);
  private readonly breakpointObserver = inject(BreakpointObserver);

  readonly currentUser = this.authService.currentUser;
  readonly loading = this.authService.loading;
  readonly isMobile = signal(false);

  constructor() {
    this.breakpointObserver
      .observe(['(max-width: 991px)'])
      .subscribe((result) => this.isMobile.set(result.matches));
  }

  readonly visibleNavItems = computed(() => {
    const role = this.authService.userRole();
    if (!role) return [];
    const cleanRole = role.replace(/^ROLE_/, '');
    return NAV_ITEMS.filter((item) =>
      item.roles.some((r) => r.replace(/^ROLE_/, '') === cleanRole)
    );
  });

  readonly roleLabel = computed(() => {
    const role = this.authService.userRole();
    if (!role) return '';
    const cleanRole = role.replace(/^ROLE_/, '');
    const labels: Record<string, string> = {
      ADMIN: 'Administrator',
      CASHIER: 'Cashier',
      INVENTORY_STAFF: 'Inventory Staff',
    };
    return labels[cleanRole] ?? role;
  });

  logout(): void {
    this.authService.logout();
  }
}
