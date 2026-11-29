import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatChipsModule } from '@angular/material/chips';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDividerModule } from '@angular/material/divider';
import { AuthService } from '../../../core/services/auth.service';
import { InventoryService } from '../../../core/services/inventory.service';
import { Product } from '../../../core/models/admin.models';

@Component({
  selector: 'app-stock-listing',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    MatCardModule,
    MatTableModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatChipsModule,
    MatButtonToggleModule,
    MatDividerModule,
  ],
  template: `
    <div class="ims-page">
      <div class="ims-header">
        <div>
          <h1>Stock Levels &amp; Low-Stock Alerts</h1>
          <p>Monitor real-time inventory levels, reorder thresholds and shortages.</p>
        </div>
        <div class="ims-header-actions">
          <button mat-raised-button color="primary" routerLink="/inventory/receive">
            <mat-icon>move_to_inbox</mat-icon> Receive Stock
          </button>
        </div>
      </div>

      @if (loading()) {
        <mat-progress-bar mode="indeterminate" class="mb-3"></mat-progress-bar>
      }

      <!-- Low Stock Alert Banner -->
      @if (lowStockCount() > 0) {
        <div class="ims-banner warning alert-banner-box">
          <mat-icon>warning_amber</mat-icon>
          <div class="alert-content">
            <strong>{{ lowStockCount() }} product(s) are at or below reorder level.</strong>
            <span>Replenishment is required to prevent stockouts.</span>
          </div>
          <button mat-flat-button color="warn" (click)="filterMode = 'low'; applyFilter()">
            View Low Stock Items
          </button>
        </div>
      }

      <mat-card class="ims-card ims-card-pad">
        <!-- Filter Toolbar -->
        <div class="ims-toolbar">
          <div class="ims-filters">
            <mat-form-field appearance="outline" density="compact" class="search-field">
              <mat-label>Search Product Name / SKU</mat-label>
              <input matInput [(ngModel)]="searchKeyword" (ngModelChange)="applyFilter()" placeholder="e.g. Milk, BEV-001" />
              <mat-icon matPrefix>search</mat-icon>
            </mat-form-field>

            <mat-button-toggle-group [(ngModel)]="filterMode" (change)="onFilterModeChange()">
              <mat-button-toggle value="all">All Products ({{ totalElements() }})</mat-button-toggle>
              <mat-button-toggle value="low">Low Stock Alerts ({{ lowStockCount() }})</mat-button-toggle>
            </mat-button-toggle-group>
          </div>

          <button mat-stroked-button (click)="refresh()" [disabled]="loading()">
            <mat-icon>refresh</mat-icon> Refresh
          </button>
        </div>

        <!-- Stock Table -->
        <div class="ims-table-wrap">
          <table class="ims-table">
            <thead>
              <tr>
                <th>Product Name</th>
                <th>SKU</th>
                <th>Category</th>
                <th class="text-right">Current Stock</th>
                <th class="text-right">Reorder Level</th>
                <th class="text-right">Unit Price</th>
                <th class="text-center">Status</th>
                <th class="text-center" style="width: 170px;">Action</th>
              </tr>
            </thead>
            <tbody>
              @if (displayedProducts().length === 0 && !loading()) {
                <tr>
                  <td colspan="8">
                    <div class="ims-empty">
                      <mat-icon>inventory_2</mat-icon>
                      No matching products found.
                    </div>
                  </td>
                </tr>
              }
              @for (product of displayedProducts(); track product.id) {
                <tr [class.alert-row]="product.currentStock <= product.reorderLevel">
                  <td>
                    <strong>{{ product.name }}</strong>
                    @if (product.description) {
                      <div class="product-desc">{{ product.description }}</div>
                    }
                  </td>
                  <td><code>{{ product.sku }}</code></td>
                  <td>{{ product.category.name || '—' }}</td>
                  <td class="text-right">
                    <span class="ims-badge"
                      [class.danger]="product.currentStock === 0"
                      [class.warning]="product.currentStock > 0 && product.currentStock <= product.reorderLevel"
                      [class.success]="product.currentStock > product.reorderLevel">
                      {{ product.currentStock }}
                    </span>
                  </td>
                  <td class="text-right">{{ product.reorderLevel }}</td>
                  <td class="text-right">₹{{ product.price | number:'1.2-2' }}</td>
                  <td class="text-center">
                    @if (product.currentStock === 0) {
                      <span class="ims-badge danger">Out of Stock</span>
                    } @else if (product.currentStock <= product.reorderLevel) {
                      <span class="ims-badge warning">Low Stock</span>
                    } @else {
                      <span class="ims-badge success">In Stock</span>
                    }
                  </td>
                  <td class="text-center">
                    <div class="row-actions">
                      @if (isAdmin()) {
                        <button
                          mat-icon-button
                          color="accent"
                          (click)="openAdjustmentDialog(product)"
                          title="Manual Stock Adjustment (Admin only)"
                        >
                          <mat-icon>tune</mat-icon>
                        </button>
                      }
                      <button
                        mat-stroked-button
                        color="primary"
                        routerLink="/inventory/receive"
                        [queryParams]="{ productId: product.id, supplierId: null }"
                      >
                        <mat-icon>add_circle_outline</mat-icon> Receive
                      </button>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <!-- Pagination -->
        @if (filterMode === 'all' && totalPages() > 1) {
          <div class="ims-pagination">
            <span>Page {{ currentPage() + 1 }} of {{ totalPages() }} ({{ totalElements() }} items)</span>
            <div class="ims-page-actions">
              <button mat-stroked-button [disabled]="currentPage() === 0" (click)="goToPage(currentPage() - 1)">
                <mat-icon>chevron_left</mat-icon> Previous
              </button>
              <button mat-stroked-button [disabled]="currentPage() >= totalPages() - 1" (click)="goToPage(currentPage() + 1)">
                Next <mat-icon>chevron_right</mat-icon>
              </button>
            </div>
          </div>
        }
      </mat-card>

      <!-- STOCK ADJUSTMENT MODAL (ADMIN ONLY) -->
      @if (adjustingProduct(); as product) {
        <div class="ims-modal-backdrop">
          <div class="ims-modal">
            <div class="ims-modal-header">
              <div class="header-title-wrap">
                <div class="ims-kpi-icon teal"><mat-icon>tune</mat-icon></div>
                <div>
                  <h2>Adjust Stock Level</h2>
                  <p>Product: <strong>{{ product.name }}</strong> (<code>{{ product.sku }}</code>)</p>
                </div>
              </div>
              <button mat-icon-button (click)="closeAdjustmentDialog()" [disabled]="adjustmentLoading()">
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <div class="stock-overview-box">
              <div class="stat-col">
                <span class="stat-label">Current Stock</span>
                <span class="stat-val">{{ product.currentStock }}</span>
              </div>
              <mat-icon class="arrow-icon">arrow_forward</mat-icon>
              <div class="stat-col">
                <span class="stat-label">Adjustment</span>
                <span class="stat-val" [class.text-green]="adjustmentQuantityChange > 0" [class.text-red]="adjustmentQuantityChange < 0">
                  {{ adjustmentQuantityChange > 0 ? '+' + adjustmentQuantityChange : adjustmentQuantityChange }}
                </span>
              </div>
              <mat-icon class="arrow-icon">trending_flat</mat-icon>
              <div class="stat-col">
                <span class="stat-label">New Balance</span>
                <span class="stat-val new-balance" [class.text-red]="(product.currentStock + adjustmentQuantityChange) < 0">
                  {{ product.currentStock + adjustmentQuantityChange }}
                </span>
              </div>
            </div>

            @if ((product.currentStock + adjustmentQuantityChange) < 0) {
              <div class="ims-banner error">
                <mat-icon>error_outline</mat-icon>
                <span>Resulting stock cannot be negative. Maximum reduction is {{ product.currentStock }}.</span>
              </div>
            }

            <mat-form-field appearance="outline" class="w-100">
              <mat-label>Quantity Change (+/-)</mat-label>
              <input
                matInput
                type="number"
                [(ngModel)]="adjustmentQuantityChange"
                placeholder="e.g. -5 for damage, +10 for correction"
                required
              />
              <mat-hint>Enter negative number to reduce, positive to increase.</mat-hint>
            </mat-form-field>

            <div class="quick-reasons-wrap">
              <span class="quick-reasons-label">Common Reasons:</span>
              <div class="chips-list">
                <button type="button" class="reason-pill" (click)="setReason('Damaged / Broken stock')">Damaged</button>
                <button type="button" class="reason-pill" (click)="setReason('Annual inventory audit discrepancy')">Audit Discrepancy</button>
                <button type="button" class="reason-pill" (click)="setReason('Stock shrinkage / Lost')">Shrinkage / Loss</button>
                <button type="button" class="reason-pill" (click)="setReason('Expired / spoiled goods')">Expired / Spoiled</button>
                <button type="button" class="reason-pill" (click)="setReason('Returned to stock')">Returned</button>
              </div>
            </div>

            <mat-form-field appearance="outline" class="w-100">
              <mat-label>Adjustment Reason *</mat-label>
              <input
                matInput
                [(ngModel)]="adjustmentReason"
                placeholder="Explain why this manual adjustment is being recorded"
                maxlength="255"
                required
              />
            </mat-form-field>

            @if (adjustmentFeedback()) {
              <div class="ims-banner error">
                <span>{{ adjustmentFeedback() }}</span>
              </div>
            }

            <div class="ims-modal-footer">
              <button mat-button (click)="closeAdjustmentDialog()" [disabled]="adjustmentLoading()">Cancel</button>
              <button
                mat-raised-button
                color="primary"
                (click)="submitStockAdjustment()"
                [disabled]="adjustmentLoading() || !isAdjustmentValid()"
              >
                <mat-icon>check_circle</mat-icon>
                {{ adjustmentLoading() ? 'Saving...' : 'Apply Stock Adjustment' }}
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .alert-banner-box { justify-content: space-between; flex-wrap: wrap; }
    .alert-content { flex: 1; display: flex; flex-direction: column; gap: 2px; }
    .product-desc { font-size: 0.78rem; color: var(--ims-text-muted); margin-top: 2px; }
    .row-actions { display: flex; gap: 4px; justify-content: center; align-items: center; }
    .header-title-wrap { display: flex; gap: 12px; align-items: center; }
    .stock-overview-box {
      display: flex;
      justify-content: space-around;
      align-items: center;
      background: var(--ims-surface-muted);
      border: 1px solid var(--ims-border);
      border-radius: var(--ims-radius-md);
      padding: 1rem;
      margin-bottom: 1.25rem;
    }
    .stat-col { display: flex; flex-direction: column; align-items: center; }
    .stat-label { font-size: 0.72rem; color: var(--ims-text-muted); text-transform: uppercase; font-weight: 600; letter-spacing: 0.04em; }
    .stat-val { font-family: var(--ims-font-display); font-size: 1.35rem; font-weight: 700; color: var(--ims-navy-900); }
    .new-balance { color: var(--ims-primary); }
    .arrow-icon { color: #94a3b8; }
    .text-green { color: var(--ims-success) !important; }
    .text-red { color: var(--ims-danger) !important; }
    .w-100 { width: 100%; }
    .quick-reasons-wrap { margin: 0.75rem 0 1rem; }
    .quick-reasons-label { font-size: 0.78rem; color: var(--ims-text-muted); display: block; margin-bottom: 6px; font-weight: 600; }
    .chips-list { display: flex; gap: 6px; flex-wrap: wrap; }
    .reason-pill {
      background: var(--ims-surface-muted);
      border: 1px solid var(--ims-border-strong);
      border-radius: 9999px;
      padding: 4px 12px;
      font-size: 0.75rem;
      font-weight: 500;
      color: var(--ims-navy-700);
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .reason-pill:hover { background: var(--ims-primary-soft); border-color: var(--ims-primary-border); color: var(--ims-primary); }
  `],
})
export class StockListingComponent implements OnInit {
  private readonly inventoryService = inject(InventoryService);
  private readonly authService = inject(AuthService);

  readonly isAdmin = this.authService.isAdmin;
  readonly loading = signal(false);
  readonly allProducts = signal<Product[]>([]);
  readonly lowStockProducts = signal<Product[]>([]);
  readonly displayedProducts = signal<Product[]>([]);
  readonly lowStockCount = signal(0);

  readonly currentPage = signal(0);
  readonly totalPages = signal(0);
  readonly totalElements = signal(0);

  searchKeyword = '';
  filterMode: 'all' | 'low' = 'all';

  // Stock Adjustment state (Admin only)
  readonly adjustingProduct = signal<Product | null>(null);
  readonly adjustmentLoading = signal(false);
  readonly adjustmentFeedback = signal<string | null>(null);
  adjustmentQuantityChange = 0;
  adjustmentReason = '';

  ngOnInit(): void {
    this.loadLowStock();
    this.loadStock(0);
  }

  loadLowStock(): void {
    this.inventoryService.getLowStockProducts(0, 500).subscribe({
      next: (page) => {
        const list = page.content ?? [];
        this.lowStockProducts.set(list);
        this.lowStockCount.set(list.length);
        if (this.filterMode === 'low') {
          this.applyFilter();
        }
      },
      error: () => {},
    });
  }

  loadStock(page: number): void {
    this.loading.set(true);
    this.inventoryService.getStockListing(page, 20).subscribe({
      next: (res) => {
        this.allProducts.set(res.content ?? []);
        this.currentPage.set(res.number ?? page);
        this.totalPages.set(res.totalPages ?? 0);
        this.totalElements.set(res.totalElements ?? 0);
        this.loading.set(false);
        this.applyFilter();
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }

  onFilterModeChange(): void {
    this.applyFilter();
  }

  applyFilter(): void {
    const list = this.filterMode === 'low' ? this.lowStockProducts() : this.allProducts();
    const kw = this.searchKeyword.trim().toLowerCase();
    if (!kw) {
      this.displayedProducts.set(list);
    } else {
      this.displayedProducts.set(
        list.filter(
          (p) =>
            p.name.toLowerCase().includes(kw) ||
            p.sku.toLowerCase().includes(kw) ||
            p.category?.name?.toLowerCase().includes(kw)
        )
      );
    }
  }

  goToPage(page: number): void {
    if (page >= 0 && page < this.totalPages()) {
      this.loadStock(page);
    }
  }

  refresh(): void {
    this.loadLowStock();
    this.loadStock(this.currentPage());
  }

  // Stock Adjustment methods
  openAdjustmentDialog(p: Product): void {
    this.adjustingProduct.set(p);
    this.adjustmentQuantityChange = 0;
    this.adjustmentReason = '';
    this.adjustmentFeedback.set(null);
  }

  closeAdjustmentDialog(): void {
    this.adjustingProduct.set(null);
    this.adjustmentQuantityChange = 0;
    this.adjustmentReason = '';
    this.adjustmentFeedback.set(null);
  }

  setReason(reason: string): void {
    this.adjustmentReason = reason;
  }

  isAdjustmentValid(): boolean {
    const prod = this.adjustingProduct();
    if (!prod) return false;
    if (!this.adjustmentQuantityChange || this.adjustmentQuantityChange === 0) return false;
    if ((prod.currentStock + this.adjustmentQuantityChange) < 0) return false;
    return !!this.adjustmentReason.trim();
  }

  submitStockAdjustment(): void {
    const prod = this.adjustingProduct();
    if (!prod || !this.isAdjustmentValid()) return;

    this.adjustmentLoading.set(true);
    this.adjustmentFeedback.set(null);

    this.inventoryService
      .adjustStock({
        productId: prod.id,
        quantityChange: Number(this.adjustmentQuantityChange),
        reason: this.adjustmentReason.trim(),
      })
      .subscribe({
        next: () => {
          this.adjustmentLoading.set(false);
          this.closeAdjustmentDialog();
          this.refresh();
        },
        error: (err) => {
          this.adjustmentLoading.set(false);
          const detail = err?.error?.detail ?? err?.error?.message ?? 'Failed to adjust stock';
          this.adjustmentFeedback.set(detail);
        },
      });
  }
}
