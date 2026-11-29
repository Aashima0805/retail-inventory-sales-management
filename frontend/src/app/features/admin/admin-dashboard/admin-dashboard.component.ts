import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatChipsModule } from '@angular/material/chips';
import { AuthService } from '../../../core/services/auth.service';
import { AdminService } from '../../../core/services/admin.service';
import {
  SalesSummaryResponse,
  TopProductResponse,
  InventoryReportResponse,
  AuditLogResponse,
} from '../../../core/models/admin.models';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatProgressBarModule,
    MatChipsModule,
  ],
  template: `
    <div class="ims-page">
      <div class="ims-header">
        <div>
          <h1>Admin Dashboard</h1>
          <p>Welcome back, <strong>{{ currentUser()?.fullName }}</strong>. Store overview and management controls.</p>
        </div>
        <div class="ims-header-actions">
          <button mat-stroked-button routerLink="/admin/reports">
            <mat-icon>bar_chart</mat-icon> Reports
          </button>
          <button mat-raised-button color="primary" routerLink="/admin/products">
            <mat-icon>add_box</mat-icon> Manage Products
          </button>
        </div>
      </div>

      @if (loading()) {
        <mat-progress-bar mode="indeterminate" class="mb-4"></mat-progress-bar>
      }

      <!-- KPI Metric Cards -->
      <div class="ims-kpi-grid">
        <div class="ims-kpi-card">
          <div class="ims-kpi-icon teal">
            <mat-icon>payments</mat-icon>
          </div>
          <div class="ims-kpi-body">
            <span class="ims-kpi-label">Total Revenue</span>
            <span class="ims-kpi-value">₹{{ (salesSummary()?.totalSalesAmount ?? 0) | number:'1.2-2' }}</span>
          </div>
        </div>

        <div class="ims-kpi-card">
          <div class="ims-kpi-icon blue">
            <mat-icon>receipt_long</mat-icon>
          </div>
          <div class="ims-kpi-body">
            <span class="ims-kpi-label">Total Sales</span>
            <span class="ims-kpi-value">{{ salesSummary()?.numberOfSales ?? 0 }}</span>
          </div>
        </div>

        <div class="ims-kpi-card">
          <div class="ims-kpi-icon purple">
            <mat-icon>shopping_bag</mat-icon>
          </div>
          <div class="ims-kpi-body">
            <span class="ims-kpi-label">Items Sold</span>
            <span class="ims-kpi-value">{{ salesSummary()?.totalItemsSold ?? 0 }}</span>
          </div>
        </div>

        <div class="ims-kpi-card" [class.alert-active]="lowStockCount() > 0" routerLink="/admin/products" class="ims-kpi-card clickable">
          <div class="ims-kpi-icon amber">
            <mat-icon>warning_amber</mat-icon>
          </div>
          <div class="ims-kpi-body">
            <span class="ims-kpi-label">Low Stock Items</span>
            <span class="ims-kpi-value" [class.warn]="lowStockCount() > 0">{{ lowStockCount() }}</span>
          </div>
        </div>
      </div>

      <!-- Quick Navigation Modules -->
      <div class="ims-section-header">
        <h2>Management Modules</h2>
      </div>
      <div class="module-grid">
        <div class="module-tile" routerLink="/admin/products">
          <div class="module-icon teal"><mat-icon>inventory_2</mat-icon></div>
          <div class="module-body">
            <h3>Products &amp; Categories</h3>
            <p>Catalog, prices, categories &amp; stock status</p>
          </div>
          <mat-icon class="module-arrow">chevron_right</mat-icon>
        </div>

        <div class="module-tile" routerLink="/admin/suppliers">
          <div class="module-icon blue"><mat-icon>local_shipping</mat-icon></div>
          <div class="module-body">
            <h3>Suppliers</h3>
            <p>Vendor directory &amp; contacts</p>
          </div>
          <mat-icon class="module-arrow">chevron_right</mat-icon>
        </div>

        <div class="module-tile" routerLink="/admin/staff">
          <div class="module-icon purple"><mat-icon>people</mat-icon></div>
          <div class="module-body">
            <h3>Staff Accounts</h3>
            <p>Manage users, credentials &amp; roles</p>
          </div>
          <mat-icon class="module-arrow">chevron_right</mat-icon>
        </div>

        <div class="module-tile" routerLink="/admin/reports">
          <div class="module-icon green"><mat-icon>bar_chart</mat-icon></div>
          <div class="module-body">
            <h3>Sales &amp; Inventory Reports</h3>
            <p>Revenue, top items &amp; stock movement</p>
          </div>
          <mat-icon class="module-arrow">chevron_right</mat-icon>
        </div>

        <div class="module-tile" routerLink="/admin/audit-logs">
          <div class="module-icon slate"><mat-icon>history</mat-icon></div>
          <div class="module-body">
            <h3>Audit Logs</h3>
            <p>System transactions &amp; security audit trail</p>
          </div>
          <mat-icon class="module-arrow">chevron_right</mat-icon>
        </div>

        <div class="module-tile" routerLink="/admin/stock-adjustment">
          <div class="module-icon amber"><mat-icon>tune</mat-icon></div>
          <div class="module-body">
            <h3>Stock Adjustment</h3>
            <p>Correct inventory for damage, theft, or audits</p>
          </div>
          <mat-icon class="module-arrow">chevron_right</mat-icon>
        </div>
      </div>

      <!-- Detailed Insights Grid -->
      <div class="insights-grid">
        <!-- Low Stock Warnings -->
        <mat-card class="ims-card">
          <div class="insight-header">
            <div class="insight-title">
              <div class="ims-kpi-icon amber"><mat-icon>notification_important</mat-icon></div>
              <div>
                <h3>Low Stock Alerts</h3>
                <p>Items below configured reorder level</p>
              </div>
            </div>
            <a routerLink="/admin/products" class="ims-link">View Catalog</a>
          </div>
          <div class="insight-body">
            @if (lowStockItems().length === 0) {
              <div class="ims-empty">
                <mat-icon>verified</mat-icon>
                All products are healthy above reorder thresholds.
              </div>
            } @else {
              <div class="ims-table-wrap">
                <table class="ims-table">
                  <thead>
                    <tr>
                      <th>SKU</th>
                      <th>Product</th>
                      <th class="text-right">Stock</th>
                      <th class="text-right">Reorder</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (item of lowStockItems(); track item.productId) {
                      <tr>
                        <td><code>{{ item.sku }}</code></td>
                        <td><strong>{{ item.name }}</strong></td>
                        <td class="text-right"><span class="ims-badge danger">{{ item.currentStock }}</span></td>
                        <td class="text-right">{{ item.reorderLevel }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </div>
        </mat-card>

        <!-- Top Selling Products -->
        <mat-card class="ims-card">
          <div class="insight-header">
            <div class="insight-title">
              <div class="ims-kpi-icon teal"><mat-icon>trending_up</mat-icon></div>
              <div>
                <h3>Top Selling Products</h3>
                <p>Best-selling items by total volume</p>
              </div>
            </div>
            <a routerLink="/admin/reports" class="ims-link">Full Report</a>
          </div>
          <div class="insight-body">
            @if (topProducts().length === 0) {
              <div class="ims-empty">
                <mat-icon>insights</mat-icon>
                No sales activity recorded yet.
              </div>
            } @else {
              <div class="ims-table-wrap">
                <table class="ims-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>SKU</th>
                      <th class="text-right">Qty Sold</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (prod of topProducts(); track prod.productId) {
                      <tr>
                        <td><strong>{{ prod.productName }}</strong></td>
                        <td><code>{{ prod.productSku }}</code></td>
                        <td class="text-right"><span class="ims-badge success">{{ prod.totalQuantitySold }}</span></td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </div>
        </mat-card>

        <!-- Recent Audit Log Activity -->
        <mat-card class="ims-card span-full">
          <div class="insight-header">
            <div class="insight-title">
              <div class="ims-kpi-icon slate"><mat-icon>schedule</mat-icon></div>
              <div>
                <h3>Recent Activity</h3>
                <p>Latest operations recorded across the store</p>
              </div>
            </div>
            <a routerLink="/admin/audit-logs" class="ims-link">Audit Trail</a>
          </div>
          <div class="insight-body">
            @if (recentLogs().length === 0) {
              <div class="ims-empty">
                <mat-icon>history</mat-icon>
                No audit logs available.
              </div>
            } @else {
              <div class="ims-table-wrap">
                <table class="ims-table">
                  <thead>
                    <tr>
                      <th>Timestamp</th>
                      <th>Event</th>
                      <th>Entity</th>
                      <th>Performed By</th>
                      <th>Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (log of recentLogs(); track log.id) {
                      <tr>
                        <td class="nowrap">{{ log.timestamp | date:'short' }}</td>
                        <td><span class="ims-badge info">{{ log.eventType }}</span></td>
                        <td>{{ log.entityName }} #{{ log.entityId }}</td>
                        <td><strong>{{ log.performedByUsername ?? 'SYSTEM' }}</strong></td>
                        <td class="details-cell">{{ log.description }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </div>
        </mat-card>
      </div>
    </div>
  `,
  styles: [`
    .module-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: 0.875rem;
      margin-bottom: 1.75rem;
    }
    .module-tile {
      background: var(--ims-surface);
      border: 1px solid var(--ims-border);
      border-radius: var(--ims-radius-md);
      padding: 1rem 1.125rem;
      display: flex;
      align-items: center;
      gap: 0.875rem;
      cursor: pointer;
      transition: transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease;
    }
    .module-tile:hover {
      transform: translateY(-2px);
      box-shadow: var(--ims-shadow-md);
      border-color: var(--ims-primary-border);
    }
    .module-icon {
      width: 40px;
      height: 40px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .module-icon.teal { background: var(--ims-primary-soft); color: var(--ims-primary); }
    .module-icon.blue { background: #eff6ff; color: #1d4ed8; }
    .module-icon.purple { background: #f5f3ff; color: #6d28d9; }
    .module-icon.green { background: var(--ims-success-soft); color: var(--ims-success); }
    .module-icon.slate { background: #f1f5f9; color: #475569; }
    .module-icon.amber { background: var(--ims-warning-soft); color: var(--ims-warning); }
    .module-body {
      flex: 1;
      min-width: 0;
    }
    .module-body h3 {
      margin: 0 0 2px;
      font-size: 0.95rem;
      font-weight: 700;
      color: var(--ims-navy-900);
    }
    .module-body p {
      margin: 0;
      font-size: 0.8rem;
      color: var(--ims-text-muted);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .module-arrow {
      color: #94a3b8;
      font-size: 20px;
      width: 20px;
      height: 20px;
    }
    .insights-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(380px, 1fr));
      gap: 1.25rem;
    }
    .span-full {
      grid-column: 1 / -1;
    }
    .insight-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1rem 1.25rem;
      border-bottom: 1px solid var(--ims-border);
      gap: 1rem;
    }
    .insight-title {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }
    .insight-title h3 {
      margin: 0;
      font-size: 1rem;
      font-weight: 700;
    }
    .insight-title p {
      margin: 0;
      font-size: 0.8rem;
      color: var(--ims-text-muted);
    }
    .insight-body {
      padding: 1rem 1.25rem;
    }
    .nowrap {
      white-space: nowrap;
    }
    .details-cell {
      color: var(--ims-text-secondary);
      max-width: 420px;
    }
    @media (max-width: 600px) {
      .insights-grid {
        grid-template-columns: 1fr;
      }
    }
  `],
})
export class AdminDashboardComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly adminService = inject(AdminService);

  readonly currentUser = this.authService.currentUser;
  readonly loading = signal(false);

  readonly salesSummary = signal<SalesSummaryResponse | null>(null);
  readonly topProducts = signal<TopProductResponse[]>([]);
  readonly lowStockItems = signal<InventoryReportResponse[]>([]);
  readonly lowStockCount = signal(0);
  readonly recentLogs = signal<AuditLogResponse[]>([]);

  ngOnInit(): void {
    this.loadDashboardData();
  }

  private loadDashboardData(): void {
    this.loading.set(true);

    this.adminService.getSalesSummary().subscribe({
      next: (summary) => this.salesSummary.set(summary),
      error: () => {},
    });

    this.adminService.getTopProducts(0, 5).subscribe({
      next: (res) => this.topProducts.set(res.content ?? []),
      error: () => {},
    });

    this.adminService.getInventoryReport(0, 100).subscribe({
      next: (res) => {
        const items = res.content ?? [];
        const low = items.filter((p) => p.isLowStock);
        this.lowStockItems.set(low);
        this.lowStockCount.set(low.length);
      },
      error: () => {},
    });

    this.adminService.getAuditLogs({ page: 0, size: 5 }).subscribe({
      next: (res) => {
        this.recentLogs.set(res.content ?? []);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
