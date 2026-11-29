import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatDividerModule } from '@angular/material/divider';
import { AuthService } from '../../../core/services/auth.service';
import { InventoryService } from '../../../core/services/inventory.service';
import { Product, StockReceiptResponse } from '../../../core/models/admin.models';

@Component({
  selector: 'app-inventory-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatProgressBarModule,
    MatDividerModule,
  ],
  template: `
    <div class="ims-page">
      <div class="ims-header">
        <div>
          <h1>Inventory Dashboard</h1>
          <p>Welcome, <strong>{{ currentUser()?.fullName ?? currentUser()?.username }}</strong>. Manage stock levels, alerts and incoming shipments.</p>
        </div>
        <div class="ims-header-actions">
          <button mat-raised-button color="primary" routerLink="/inventory/receive">
            <mat-icon>move_to_inbox</mat-icon> Receive Stock
          </button>
        </div>
      </div>

      @if (loading()) {
        <mat-progress-bar mode="indeterminate" class="mb-4"></mat-progress-bar>
      }

      <!-- KPI Metric Cards -->
      <div class="ims-kpi-grid">
        <div class="ims-kpi-card clickable" routerLink="/inventory/stock">
          <div class="ims-kpi-icon blue">
            <mat-icon>inventory_2</mat-icon>
          </div>
          <div class="ims-kpi-body">
            <span class="ims-kpi-label">Total Products</span>
            <span class="ims-kpi-value">{{ totalProducts() }}</span>
          </div>
        </div>

        <div class="ims-kpi-card clickable" [class.alert-active]="lowStockCount() > 0" routerLink="/inventory/stock">
          <div class="ims-kpi-icon" [class.amber]="lowStockCount() > 0" [class.slate]="lowStockCount() === 0">
            <mat-icon>warning_amber</mat-icon>
          </div>
          <div class="ims-kpi-body">
            <span class="ims-kpi-label">Low Stock Alerts</span>
            <span class="ims-kpi-value" [class.warn]="lowStockCount() > 0">{{ lowStockCount() }}</span>
          </div>
        </div>

        <div class="ims-kpi-card clickable" routerLink="/inventory/receipts">
          <div class="ims-kpi-icon green">
            <mat-icon>local_shipping</mat-icon>
          </div>
          <div class="ims-kpi-body">
            <span class="ims-kpi-label">Recent Receipts</span>
            <span class="ims-kpi-value">{{ totalReceipts() }}</span>
          </div>
        </div>

        <div class="ims-kpi-card">
          <div class="ims-kpi-icon purple">
            <mat-icon>storefront</mat-icon>
          </div>
          <div class="ims-kpi-body">
            <span class="ims-kpi-label">Active Suppliers</span>
            <span class="ims-kpi-value">{{ totalSuppliers() }}</span>
          </div>
        </div>
      </div>

      <!-- Low Stock Alert Banner / Panel -->
      @if (lowStockCount() > 0) {
        <div class="mb-4">
          <div class="ims-section-header">
            <h2><mat-icon class="warn-icon">error_outline</mat-icon> Low Stock Items Needing Reorder ({{ lowStockCount() }})</h2>
            <a routerLink="/inventory/stock" class="ims-link">View All Alerts &rarr;</a>
          </div>

          <mat-card class="ims-card ims-card-pad">
            <div class="ims-table-wrap">
              <table class="ims-table">
                <thead>
                  <tr>
                    <th>Product Name</th>
                    <th>SKU</th>
                    <th class="text-right">Current Stock</th>
                    <th class="text-right">Reorder Level</th>
                    <th class="text-center">Status</th>
                    <th class="text-center" style="width: 150px;">Action</th>
                  </tr>
                </thead>
                <tbody>
                  @for (prod of lowStockProducts().slice(0, 5); track prod.id) {
                    <tr class="alert-row">
                      <td><strong>{{ prod.name }}</strong></td>
                      <td><code>{{ prod.sku }}</code></td>
                      <td class="text-right">
                        <span class="ims-badge" [class.danger]="prod.currentStock === 0" [class.warning]="prod.currentStock > 0">
                          {{ prod.currentStock }}
                        </span>
                      </td>
                      <td class="text-right">{{ prod.reorderLevel }}</td>
                      <td class="text-center">
                        @if (prod.currentStock === 0) {
                          <span class="ims-badge danger">Out of Stock</span>
                        } @else {
                          <span class="ims-badge warning">Low Stock</span>
                        }
                      </td>
                      <td class="text-center">
                        <button
                          mat-stroked-button
                          color="primary"
                          routerLink="/inventory/receive"
                          [queryParams]="{ productId: prod.id }"
                        >
                          <mat-icon>add_circle</mat-icon> Receive
                        </button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </mat-card>
        </div>
      }

      <!-- Quick Action Navigation Modules -->
      <div class="ims-section-header">
        <h2>Quick Actions</h2>
      </div>
      <div class="actions-grid">
        <div class="action-tile highlight" routerLink="/inventory/receive">
          <div class="action-icon teal"><mat-icon>move_to_inbox</mat-icon></div>
          <div class="action-body">
            <h3>Receive Incoming Stock</h3>
            <p>Record supplier shipments &amp; generate receipt vouchers</p>
          </div>
          <mat-icon class="action-arrow">chevron_right</mat-icon>
        </div>

        <div class="action-tile" routerLink="/inventory/stock">
          <div class="action-icon blue"><mat-icon>inventory_2</mat-icon></div>
          <div class="action-body">
            <h3>Stock Levels &amp; Alerts</h3>
            <p>Browse catalog balances and filter low stock items</p>
          </div>
          <mat-icon class="action-arrow">chevron_right</mat-icon>
        </div>

        <div class="action-tile" routerLink="/inventory/receipts">
          <div class="action-icon purple"><mat-icon>receipt_long</mat-icon></div>
          <div class="action-body">
            <h3>Receipt History</h3>
            <p>View past shipment records and delivery breakdown</p>
          </div>
          <mat-icon class="action-arrow">chevron_right</mat-icon>
        </div>
      </div>

      <!-- Recent Receipts Table -->
      <div class="ims-section-header">
        <h2>Recent Stock Receipts</h2>
        <a routerLink="/inventory/receipts" class="ims-link">View All Receipts &rarr;</a>
      </div>

      <mat-card class="ims-card ims-card-pad">
        <div class="ims-table-wrap">
          <table class="ims-table">
            <thead>
              <tr>
                <th>Receipt #</th>
                <th>Received Date</th>
                <th>Supplier</th>
                <th>Received By</th>
                <th class="text-right">Total Units</th>
                <th class="text-center" style="width: 90px;">Details</th>
              </tr>
            </thead>
            <tbody>
              @if (recentReceipts().length === 0 && !loading()) {
                <tr>
                  <td colspan="6">
                    <div class="ims-empty">
                      <mat-icon>local_shipping</mat-icon>
                      No recent stock receipts found.
                    </div>
                  </td>
                </tr>
              }
              @for (receipt of recentReceipts(); track receipt.id) {
                <tr>
                  <td><code>{{ receipt.receiptReference }}</code></td>
                  <td>{{ receipt.receivedDate | date:'medium' }}</td>
                  <td><strong>{{ receipt.supplierName }}</strong></td>
                  <td>{{ receipt.receivedByUsername }}</td>
                  <td class="text-right">
                    <span class="ims-badge info">{{ receipt.totalQuantityReceived }} units</span>
                  </td>
                  <td class="text-center">
                    <button mat-icon-button color="primary" (click)="viewReceipt(receipt)" title="View Receipt">
                      <mat-icon>visibility</mat-icon>
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </mat-card>
    </div>

    <!-- QUICK RECEIPT DETAILS MODAL -->
    @if (selectedReceipt(); as receipt) {
      <div class="ims-modal-backdrop" (click)="closeReceipt()">
        <div class="ims-modal lg" (click)="$event.stopPropagation()">
          <div class="ims-modal-header">
            <div>
              <h2>Receipt Details</h2>
              <code>{{ receipt.receiptReference }}</code>
            </div>
            <button mat-icon-button (click)="closeReceipt()">
              <mat-icon>close</mat-icon>
            </button>
          </div>

          <div class="info-grid">
            <div>
              <span class="info-label">Supplier</span>
              <strong>{{ receipt.supplierName }}</strong>
            </div>
            <div>
              <span class="info-label">Date</span>
              <strong>{{ receipt.receivedDate | date:'medium' }}</strong>
            </div>
            <div>
              <span class="info-label">Received By</span>
              <strong>{{ receipt.receivedByUsername }}</strong>
            </div>
            <div>
              <span class="info-label">Total Units</span>
              <strong>{{ receipt.totalQuantityReceived }} units</strong>
            </div>
            @if (receipt.notes) {
              <div class="span-2">
                <span class="info-label">Notes</span>
                <span>{{ receipt.notes }}</span>
              </div>
            }
          </div>

          <h3 class="sub-heading">Line Items</h3>
          <div class="ims-table-wrap">
            <table class="ims-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th class="text-right">Quantity</th>
                  <th class="text-right">Unit Cost</th>
                  <th class="text-right">Line Total</th>
                </tr>
              </thead>
              <tbody>
                @for (item of receipt.items; track item.id) {
                  <tr>
                    <td><strong>{{ item.productName }}</strong></td>
                    <td><code>{{ item.productSku }}</code></td>
                    <td class="text-right"><strong>+{{ item.quantityReceived }}</strong></td>
                    <td class="text-right">₹{{ item.unitCost | number:'1.2-2' }}</td>
                    <td class="text-right"><strong>₹{{ (item.quantityReceived * item.unitCost) | number:'1.2-2' }}</strong></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <div class="ims-modal-footer">
            <button mat-stroked-button (click)="closeReceipt()">Close</button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .warn-icon { color: var(--ims-danger); }
    .actions-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 1rem;
      margin-bottom: 1.75rem;
    }
    .action-tile {
      background: var(--ims-surface);
      border: 1px solid var(--ims-border);
      border-radius: var(--ims-radius-md);
      padding: 1.125rem 1.25rem;
      display: flex;
      align-items: center;
      gap: 1rem;
      cursor: pointer;
      transition: transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease;
    }
    .action-tile:hover {
      transform: translateY(-2px);
      box-shadow: var(--ims-shadow-md);
      border-color: var(--ims-primary-border);
    }
    .action-tile.highlight { border-left: 4px solid var(--ims-primary); }
    .action-icon {
      width: 44px;
      height: 44px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .action-icon.teal { background: var(--ims-primary-soft); color: var(--ims-primary); }
    .action-icon.blue { background: #eff6ff; color: #1d4ed8; }
    .action-icon.purple { background: #f5f3ff; color: #6d28d9; }
    .action-body { flex: 1; }
    .action-body h3 { margin: 0 0 2px; font-size: 0.975rem; font-weight: 700; }
    .action-body p { margin: 0; font-size: 0.8rem; color: var(--ims-text-muted); }
    .action-arrow { color: #94a3b8; }
    .info-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.75rem 1rem;
      font-size: 0.875rem;
      margin-bottom: 1.25rem;
      background: var(--ims-surface-muted);
      border: 1px solid var(--ims-border);
      border-radius: var(--ims-radius-md);
      padding: 1rem;
    }
    .info-grid > div { display: flex; flex-direction: column; gap: 2px; }
    .info-label { font-size: 0.72rem; text-transform: uppercase; font-weight: 600; color: var(--ims-text-muted); }
    .span-2 { grid-column: span 2; }
    .sub-heading { font-size: 0.95rem; font-weight: 700; margin: 0 0 0.625rem; }
  `],
})
export class InventoryDashboardComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly inventoryService = inject(InventoryService);

  readonly currentUser = this.authService.currentUser;
  readonly loading = signal(false);

  readonly totalProducts = signal(0);
  readonly lowStockCount = signal(0);
  readonly totalReceipts = signal(0);
  readonly totalSuppliers = signal(0);

  readonly lowStockProducts = signal<Product[]>([]);
  readonly recentReceipts = signal<StockReceiptResponse[]>([]);
  readonly selectedReceipt = signal<StockReceiptResponse | null>(null);

  ngOnInit(): void {
    this.loadDashboardData();
  }

  loadDashboardData(): void {
    this.loading.set(true);

    // 1. Load stock count
    this.inventoryService.getStockListing(0, 1).subscribe({
      next: (res) => this.totalProducts.set(res.totalElements ?? 0),
      error: () => {},
    });

    // 2. Load low stock items
    this.inventoryService.getLowStockProducts(0, 50).subscribe({
      next: (res) => {
        const items = res.content ?? [];
        this.lowStockProducts.set(items);
        this.lowStockCount.set(res.totalElements ?? items.length);
      },
      error: () => {},
    });

    // 3. Load recent receipts
    this.inventoryService.getReceiptHistory(undefined, undefined, 0, 5).subscribe({
      next: (res) => {
        this.recentReceipts.set(res.content ?? []);
        this.totalReceipts.set(res.totalElements ?? 0);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      },
    });

    // 4. Load suppliers count
    this.inventoryService.getActiveSuppliers().subscribe({
      next: (res) => this.totalSuppliers.set(res.totalElements ?? res.content?.length ?? 0),
      error: () => {},
    });
  }

  viewReceipt(receipt: StockReceiptResponse): void {
    this.selectedReceipt.set(receipt);
  }

  closeReceipt(): void {
    this.selectedReceipt.set(null);
  }
}
