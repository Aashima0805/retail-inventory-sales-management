import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatChipsModule } from '@angular/material/chips';
import { AdminService } from '../../../core/services/admin.service';
import { Supplier, SupplierRequest, StockReceiptResponse } from '../../../core/models/admin.models';

@Component({
  selector: 'app-supplier-management',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatChipsModule,
  ],
  template: `
    <div class="ims-page">
      <div class="ims-header">
        <div>
          <h1>Supplier Management</h1>
          <p>Maintain vendor directory and contact information for stock deliveries.</p>
        </div>
        <div class="ims-header-actions">
          <button mat-raised-button color="primary" (click)="openForm()">
            <mat-icon>add_business</mat-icon> New Supplier
          </button>
        </div>
      </div>

      @if (loading()) {
        <mat-progress-bar mode="indeterminate" class="mb-3"></mat-progress-bar>
      }

      @if (feedbackMessage()) {
        <div class="ims-banner" [class.success]="feedbackType() === 'success'" [class.error]="feedbackType() === 'error'">
          <mat-icon>{{ feedbackType() === 'success' ? 'check_circle' : 'error_outline' }}</mat-icon>
          <span>{{ feedbackMessage() }}</span>
        </div>
      }

      <mat-card class="ims-card ims-card-pad">
        <div class="ims-toolbar">
          <div class="ims-filters">
            <mat-form-field appearance="outline" density="compact" class="search-field">
              <mat-label>Search Suppliers</mat-label>
              <input matInput [(ngModel)]="searchKeyword" (keyup.enter)="loadSuppliers()" placeholder="e.g. Apex, Rajesh" />
              <mat-icon matPrefix>search</mat-icon>
            </mat-form-field>

            <mat-form-field appearance="outline" density="compact">
              <mat-label>Status</mat-label>
              <mat-select [(ngModel)]="selectedStatusFilter" (selectionChange)="loadSuppliers()">
                <mat-option [value]="null">All Suppliers</mat-option>
                <mat-option [value]="true">Active Only</mat-option>
                <mat-option [value]="false">Inactive Only</mat-option>
              </mat-select>
            </mat-form-field>

            <button mat-flat-button color="primary" (click)="loadSuppliers()">Filter</button>
            <button mat-stroked-button (click)="resetFilters()">Reset</button>
          </div>
        </div>

        <!-- Supplier Form -->
        @if (showForm()) {
          <div class="ims-form-panel">
            <div class="ims-form-panel-header">
              <h3>{{ editingSupplierId() ? 'Edit Supplier' : 'Add New Supplier' }}</h3>
            </div>
            <form [formGroup]="supplierForm" (ngSubmit)="saveSupplier()">
              <div class="ims-form-row">
                <mat-form-field appearance="outline">
                  <mat-label>Supplier Name</mat-label>
                  <input matInput formControlName="name" placeholder="e.g. Apex Food Distributors" />
                  @if (supplierForm.get('name')?.invalid && supplierForm.get('name')?.touched) {
                    <mat-error>Name is required (max 150 chars)</mat-error>
                  }
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>Contact Person</mat-label>
                  <input matInput formControlName="contactPerson" placeholder="e.g. Rajesh Sharma" />
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>Phone</mat-label>
                  <input matInput formControlName="phone" placeholder="+91 98765 43210" />
                </mat-form-field>
              </div>

              <div class="ims-form-row">
                <mat-form-field appearance="outline">
                  <mat-label>Email</mat-label>
                  <input matInput type="email" formControlName="email" placeholder="orders@supplier.com" />
                  @if (supplierForm.get('email')?.invalid && supplierForm.get('email')?.touched) {
                    <mat-error>Enter a valid email address</mat-error>
                  }
                </mat-form-field>

                <mat-form-field appearance="outline" class="flex-grow">
                  <mat-label>Address</mat-label>
                  <input matInput formControlName="address" placeholder="Physical location / city" />
                </mat-form-field>
              </div>

              <div class="ims-form-actions">
                <button mat-button type="button" (click)="cancelForm()">Cancel</button>
                <button mat-raised-button color="primary" type="submit" [disabled]="supplierForm.invalid || loading()">
                  {{ editingSupplierId() ? 'Update Supplier' : 'Save Supplier' }}
                </button>
              </div>
            </form>
          </div>
        }

        <!-- Suppliers Table -->
        <div class="ims-table-wrap">
          <table class="ims-table">
            <thead>
              <tr>
                <th>Supplier Name</th>
                <th>Contact Person</th>
                <th>Phone</th>
                <th>Email</th>
                <th>Address</th>
                <th class="text-center">Status</th>
                <th class="text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              @if (suppliers().length === 0) {
                <tr>
                  <td colspan="7">
                    <div class="ims-empty">
                      <mat-icon>local_shipping</mat-icon>
                      No suppliers found matching criteria.
                    </div>
                  </td>
                </tr>
              }
              @for (s of suppliers(); track s.id) {
                <tr [class.inactive-row]="!s.isActive">
                  <td><strong>{{ s.name }}</strong></td>
                  <td>{{ s.contactPerson ?? '—' }}</td>
                  <td>{{ s.phone ?? '—' }}</td>
                  <td>{{ s.email ?? '—' }}</td>
                  <td>{{ s.address ?? '—' }}</td>
                  <td class="text-center">
                    <span class="ims-badge" [class.info]="s.isActive" [class.neutral]="!s.isActive">
                      {{ s.isActive ? 'Active' : 'Inactive' }}
                    </span>
                  </td>
                  <td class="text-center nowrap">
                    <button mat-icon-button color="accent" (click)="viewSupplierReceipts(s)" title="View Stock Receipts">
                      <mat-icon>receipt_long</mat-icon>
                    </button>
                    <button mat-icon-button color="primary" (click)="editSupplier(s)" title="Edit Supplier">
                      <mat-icon>edit</mat-icon>
                    </button>
                    @if (s.isActive) {
                      <button mat-icon-button color="warn" (click)="deactivateSupplier(s)" title="Deactivate Supplier">
                        <mat-icon>block</mat-icon>
                      </button>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </mat-card>

      <!-- Supplier Stock Receipts Modal -->
      @if (selectedSupplierForReceipts()) {
        <div class="ims-modal-backdrop" (click)="closeSupplierReceipts()">
          <div class="ims-modal lg" (click)="$event.stopPropagation()">
            <div class="ims-modal-header">
              <div>
                <h2>Stock Receipts &mdash; {{ selectedSupplierForReceipts()?.name }}</h2>
                <p>All incoming stock deliveries from this supplier</p>
              </div>
              <button mat-icon-button (click)="closeSupplierReceipts()">
                <mat-icon>close</mat-icon>
              </button>
            </div>

            @if (receiptsLoading()) {
              <mat-progress-bar mode="indeterminate" class="mb-3"></mat-progress-bar>
            }

            <div class="ims-table-wrap">
              <table class="ims-table">
                <thead>
                  <tr>
                    <th>Receipt Ref</th>
                    <th>Received Date</th>
                    <th>Received By</th>
                    <th class="text-right">Total Units</th>
                    <th>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  @if (supplierReceipts().length === 0 && !receiptsLoading()) {
                    <tr>
                      <td colspan="5">
                        <div class="ims-empty">No stock receipts found for this supplier.</div>
                      </td>
                    </tr>
                  }
                  @for (r of supplierReceipts(); track r.id) {
                    <tr>
                      <td><code>{{ r.receiptReference }}</code></td>
                      <td>{{ r.receivedDate | date:'medium' }}</td>
                      <td>{{ r.receivedByUsername }}</td>
                      <td class="text-right"><strong>{{ r.totalQuantityReceived }}</strong></td>
                      <td>{{ r.notes ?? '—' }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>

            <div class="ims-modal-footer">
              <button mat-stroked-button (click)="closeSupplierReceipts()">Close</button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .nowrap { white-space: nowrap; }
  `],
})
export class SupplierManagementComponent implements OnInit {
  private readonly adminService = inject(AdminService);
  private readonly fb = inject(FormBuilder);

  readonly loading = signal(false);
  readonly suppliers = signal<Supplier[]>([]);
  readonly feedbackMessage = signal<string | null>(null);
  readonly feedbackType = signal<'success' | 'error'>('success');

  readonly showForm = signal(false);
  readonly editingSupplierId = signal<number | null>(null);
  readonly selectedSupplierForReceipts = signal<Supplier | null>(null);
  readonly supplierReceipts = signal<StockReceiptResponse[]>([]);
  readonly receiptsLoading = signal(false);
  supplierForm!: FormGroup;

  searchKeyword = '';
  selectedStatusFilter: boolean | null = null;

  ngOnInit(): void {
    this.initForm();
    this.loadSuppliers();
  }

  private initForm(): void {
    this.supplierForm = this.fb.group({
      name: ['', [Validators.required, Validators.maxLength(150)]],
      contactPerson: ['', [Validators.maxLength(100)]],
      phone: ['', [Validators.maxLength(25)]],
      email: ['', [Validators.email, Validators.maxLength(100)]],
      address: [''],
    });
  }

  loadSuppliers(): void {
    this.loading.set(true);
    this.adminService
      .getSuppliers({
        keyword: this.searchKeyword.trim() || undefined,
        isActive: this.selectedStatusFilter ?? undefined,
        page: 0,
        size: 50,
      })
      .subscribe({
        next: (res) => {
          this.suppliers.set(res.content ?? []);
          this.loading.set(false);
        },
        error: () => {
          this.showFeedback('Failed to load suppliers', 'error');
          this.loading.set(false);
        },
      });
  }

  resetFilters(): void {
    this.searchKeyword = '';
    this.selectedStatusFilter = null;
    this.loadSuppliers();
  }

  openForm(): void {
    this.editingSupplierId.set(null);
    this.supplierForm.reset({
      name: '',
      contactPerson: '',
      phone: '',
      email: '',
      address: '',
    });
    this.showForm.set(true);
  }

  editSupplier(s: Supplier): void {
    this.editingSupplierId.set(s.id);
    this.supplierForm.setValue({
      name: s.name,
      contactPerson: s.contactPerson ?? '',
      phone: s.phone ?? '',
      email: s.email ?? '',
      address: s.address ?? '',
    });
    this.showForm.set(true);
  }

  cancelForm(): void {
    this.showForm.set(false);
    this.editingSupplierId.set(null);
  }

  saveSupplier(): void {
    if (this.supplierForm.invalid) return;

    this.loading.set(true);
    const req: SupplierRequest = this.supplierForm.value;
    const supId = this.editingSupplierId();

    const action$ = supId
      ? this.adminService.updateSupplier(supId, req)
      : this.adminService.createSupplier(req);

    action$.subscribe({
      next: () => {
        this.showFeedback(supId ? 'Supplier updated successfully' : 'Supplier added successfully', 'success');
        this.showForm.set(false);
        this.loadSuppliers();
      },
      error: (err) => {
        this.loading.set(false);
        const detail = err?.error?.detail ?? 'Failed to save supplier';
        this.showFeedback(detail, 'error');
      },
    });
  }

  deactivateSupplier(s: Supplier): void {
    if (!confirm(`Are you sure you want to deactivate supplier "${s.name}"?`)) {
      return;
    }
    this.loading.set(true);
    this.adminService.deactivateSupplier(s.id).subscribe({
      next: () => {
        this.showFeedback(`Supplier "${s.name}" deactivated`, 'success');
        this.loadSuppliers();
      },
      error: () => {
        this.loading.set(false);
        this.showFeedback('Failed to deactivate supplier', 'error');
      },
    });
  }

  viewSupplierReceipts(supplier: Supplier): void {
    this.selectedSupplierForReceipts.set(supplier);
    this.supplierReceipts.set([]);
    this.receiptsLoading.set(true);
    this.adminService.getStockMovements('RECEIPTS', { supplierId: supplier.id, page: 0, size: 50 }).subscribe({
      next: (res) => {
        this.supplierReceipts.set((res.content as StockReceiptResponse[]) ?? []);
        this.receiptsLoading.set(false);
      },
      error: () => {
        this.receiptsLoading.set(false);
        this.showFeedback('Failed to load stock receipts for supplier', 'error');
      },
    });
  }

  closeSupplierReceipts(): void {
    this.selectedSupplierForReceipts.set(null);
    this.supplierReceipts.set([]);
  }

  private showFeedback(msg: string, type: 'success' | 'error'): void {
    this.feedbackMessage.set(msg);
    this.feedbackType.set(type);
    setTimeout(() => this.feedbackMessage.set(null), 5000);
  }
}
