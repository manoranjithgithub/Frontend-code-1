import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, ValidatorFn, AbstractControl, ValidationErrors } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { PricingsService } from '../pricing.service';
import { SharedService } from '../../../shared/services/shared.service';
import { ToastrService } from 'ngx-toastr';

interface Recipient {
  id: string;
  email: string;
}

@Component({
  selector: 'app-usage-limits',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './usage-limits.component.html',
  styleUrl: './usage-limits.component.scss'
})
export class UsageLimitsComponent implements OnInit {
  @Output() limitsSaved = new EventEmitter<void>();

  limitsForm!: FormGroup;
  recipientForm!: FormGroup;

  currentDailyUsage = 0;
  currentMonthlyUsage = 0;
  recipients: Recipient[] = [];
  editingRecipient: Recipient | null = null;

  loading = false;
  savingLimits = false;
  addingRecipient = false;
  savingRecipient = false;
  isBusiness = false;

  isEditingDaily = false;
  isEditingMonthly = false;
  dailyLimitLoaded = 0;
  monthlyLimitLoaded = 0;

  constructor(
    private fb: FormBuilder,
    private http: PricingsService,
    private sharedService: SharedService,
    private toastr: ToastrService
  ) {
    this.initForms();
  }

  ngOnInit(): void {
    this.sharedService.user$.subscribe((user: any) => {
      this.isBusiness = user?.owner !== 'nimbuz';
    });
    this.loadData();
  }

  private initForms(): void {
    this.limitsForm = this.fb.group({
      dailyLimit: [{ value: 0, disabled: true }, [Validators.required, Validators.min(0)]],
      monthlyLimit: [{ value: 0, disabled: true }, [Validators.required, Validators.min(0)]]
    });

    this.recipientForm = this.fb.group({
      newEmail: ['', [Validators.required, Validators.email, this.duplicateEmailValidator()]]
    });
  }

  loadData(): void {
    const accountId = localStorage.getItem('accountId') || '';
    if (!accountId) return;

    this.loading = true;

    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const date = now.getDate();

    const dailyStart = new Date(Date.UTC(year, month, date, 0, 0, 0, 0));
    const dailyEnd = new Date(Date.UTC(year, month, date, 23, 59, 59, 999));
    const dailyFrom = this.formatDateAsUtcTimestamp(dailyStart);
    const dailyTo = this.formatDateAsUtcTimestamp(dailyEnd);

    const monthlyStart = new Date(Date.UTC(year, month, 1, 0, 0, 0, 0));
    const monthlyEnd = new Date(Date.UTC(year, month + 1, 0, 23, 59, 59, 999));
    const monthlyFrom = this.formatDateAsUtcTimestamp(monthlyStart);
    const monthlyTo = this.formatDateAsUtcTimestamp(monthlyEnd);

    forkJoin([
      this.http.getAccountUsageLimits(accountId).pipe(
        catchError((err) => {
          console.error('Error loading account limits:', err);
          return of({ success: false, data: null });
        })
      ),
      this.http.getNotificationRecipients(accountId).pipe(
        catchError((err) => {
          console.error('Error loading recipients:', err);
          return of({ success: false, data: [] });
        })
      ),
      this.http.getCostByService(accountId, dailyFrom, dailyTo).pipe(
        catchError((err) => {
          console.error('Error loading daily cost:', err);
          return of({ data: { totalCost: 0 } });
        })
      ),
      this.http.getCostByService(accountId, monthlyFrom, monthlyTo).pipe(
        catchError((err) => {
          console.error('Error loading monthly cost:', err);
          return of({ data: { totalCost: 0 } });
        })
      )
    ]).subscribe({
      next: ([limitsRes, recipientsRes, dailyCostRes, monthlyCostRes]: [any, any, any, any]) => {
        if (limitsRes && limitsRes.success && limitsRes.data) {
          this.dailyLimitLoaded = limitsRes.data.dailyUsageLimit;
          this.monthlyLimitLoaded = limitsRes.data.monthlyUsageLimit;
          this.limitsForm.patchValue({
            dailyLimit: this.dailyLimitLoaded,
            monthlyLimit: this.monthlyLimitLoaded
          });
        }
        if (recipientsRes && recipientsRes.success && recipientsRes.data) {
          this.recipients = recipientsRes.data;
          this.updateRecipientFormValidators();
        }
        this.currentDailyUsage = dailyCostRes?.data?.totalCost ?? dailyCostRes?.totalCost ?? 0;
        this.currentMonthlyUsage = monthlyCostRes?.data?.totalCost ?? monthlyCostRes?.totalCost ?? 0;
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading usage limits data:', err);
        this.toastr.error('Failed to load usage limits data');
        this.loading = false;
      }
    });
  }

  private formatDateAsUtcTimestamp(date: Date): string {
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    const day = String(date.getUTCDate()).padStart(2, '0');
    const hours = String(date.getUTCHours()).padStart(2, '0');
    const minutes = String(date.getUTCMinutes()).padStart(2, '0');
    const seconds = String(date.getUTCSeconds()).padStart(2, '0');
    const milliseconds = String(date.getUTCMilliseconds()).padStart(3, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}.${milliseconds}Z`;
  }

  onSaveLimits(): void {
    if (this.limitsForm.invalid) return;

    const accountId = localStorage.getItem('accountId') || '';
    if (!accountId) return;

    this.savingLimits = true;
    const { dailyLimit, monthlyLimit } = this.limitsForm.getRawValue();

    this.http.updateAccountUsageLimits(accountId, dailyLimit, monthlyLimit).subscribe({
      next: (res) => {
        if (res.success) {
          this.toastr.success('Account usage limits updated successfully');
          this.dailyLimitLoaded = dailyLimit;
          this.monthlyLimitLoaded = monthlyLimit;
          this.isEditingDaily = false;
          this.isEditingMonthly = false;
          this.limitsForm.get('dailyLimit')?.disable();
          this.limitsForm.get('monthlyLimit')?.disable();
          this.limitsSaved.emit();
        }
        this.savingLimits = false;
      },
      error: (err) => {
        console.error('Error updating usage limits:', err);
        this.toastr.error('Failed to update usage limits');
        this.savingLimits = false;
      }
    });
  }

  enableEdit(field: 'daily' | 'monthly'): void {
    if (field === 'daily') {
      this.isEditingDaily = true;
      this.limitsForm.get('dailyLimit')?.enable();
      setTimeout(() => {
        const element = document.getElementById('dailyLimit');
        if (element) {
          element.focus();
        }
      }, 50);
    } else {
      this.isEditingMonthly = true;
      this.limitsForm.get('monthlyLimit')?.enable();
      setTimeout(() => {
        const element = document.getElementById('monthlyLimit');
        if (element) {
          element.focus();
        }
      }, 50);
    }
  }

  cancelEdit(field: 'daily' | 'monthly'): void {
    if (field === 'daily') {
      this.isEditingDaily = false;
      this.limitsForm.get('dailyLimit')?.setValue(this.dailyLimitLoaded);
      this.limitsForm.get('dailyLimit')?.disable();
    } else {
      this.isEditingMonthly = false;
      this.limitsForm.get('monthlyLimit')?.setValue(this.monthlyLimitLoaded);
      this.limitsForm.get('monthlyLimit')?.disable();
    }
  }

  onStartEdit(recipient: Recipient): void {
    this.editingRecipient = recipient;
    this.recipientForm.patchValue({
      newEmail: recipient.email
    });
    this.updateRecipientFormValidators();
  }

  onCancelEdit(): void {
    this.editingRecipient = null;
    this.recipientForm.reset();
    this.updateRecipientFormValidators();
  }

  onSaveRecipient(): void {
    if (this.recipientForm.invalid) return;

    const accountId = localStorage.getItem('accountId') || '';
    if (!accountId) return;

    const email = this.recipientForm.value.newEmail.trim();

    if (this.editingRecipient) {
      this.savingRecipient = true;
      const oldEmail = this.editingRecipient.email;
      this.http.updateNotificationRecipient(accountId, oldEmail, email).subscribe({
        next: (res) => {
          if (res.success && res.data) {
            const idx = this.recipients.findIndex((r) => r.id === this.editingRecipient?.id);
            if (idx !== -1) {
              this.recipients[idx] = res.data;
            }
            this.editingRecipient = null;
            this.recipientForm.reset();
            this.updateRecipientFormValidators();
            this.toastr.success('Recipient updated successfully');
          }
          this.savingRecipient = false;
        },
        error: (err) => {
          console.error('Error updating recipient:', err);
          this.toastr.error(err.message || 'Failed to update recipient');
          this.savingRecipient = false;
        }
      });
    } else {
      this.addingRecipient = true;
      this.http.addNotificationRecipient(accountId, email).subscribe({
        next: (res) => {
          if (res.success && res.data) {
            this.recipients.push(res.data);
            this.recipientForm.reset();
            this.updateRecipientFormValidators();
            this.toastr.success('Recipient added successfully');
          }
          this.addingRecipient = false;
        },
        error: (err) => {
          console.error('Error adding recipient:', err);
          this.toastr.error(err.message || 'Failed to add recipient');
          this.addingRecipient = false;
        }
      });
    }
  }

  onDeleteRecipient(email: string): void {
    const accountId = localStorage.getItem('accountId') || '';
    if (!accountId) return;

    this.http.deleteNotificationRecipient(accountId, email).subscribe({
      next: (res) => {
        if (res.success) {
          if (this.editingRecipient && this.editingRecipient.email.toLowerCase() === email.toLowerCase()) {
            this.onCancelEdit();
          }
          this.recipients = this.recipients.filter((r) => r.email.toLowerCase() !== email.toLowerCase());
          this.updateRecipientFormValidators();
          this.toastr.success('Recipient removed successfully');
        }
      },
      error: (err) => {
        console.error('Error deleting recipient:', err);
        this.toastr.error('Failed to remove recipient');
      }
    });
  }

  duplicateEmailValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!control.value) return null;
      const isDuplicate = this.recipients.some(
        (r) =>
          r.email.toLowerCase() === control.value.toLowerCase() &&
          (!this.editingRecipient || r.id !== this.editingRecipient.id)
      );
      return isDuplicate ? { duplicate: true } : null;
    };
  }

  updateRecipientFormValidators(): void {
    this.recipientForm.get('newEmail')?.setValidators([
      Validators.required,
      Validators.email,
      this.duplicateEmailValidator()
    ]);
    this.recipientForm.get('newEmail')?.updateValueAndValidity();
  }

  get dailyProgressPercent(): number {
    const limit = this.limitsForm.get('dailyLimit')?.value || 0;
    if (limit <= 0) return 0;
    return Math.min(100, (this.currentDailyUsage / limit) * 100);
  }

  get isDailyExceeded(): boolean {
    const limit = this.limitsForm.get('dailyLimit')?.value || 0;
    return this.currentDailyUsage > limit;
  }

  get monthlyProgressPercent(): number {
    const limit = this.limitsForm.get('monthlyLimit')?.value || 0;
    if (limit <= 0) return 0;
    return Math.min(100, (this.currentMonthlyUsage / limit) * 100);
  }

  get isMonthlyExceeded(): boolean {
    const limit = this.limitsForm.get('monthlyLimit')?.value || 0;
    return this.currentMonthlyUsage > limit;
  }

  formatMoney(amount: number): string {
    return this.sharedService.formatMoney(amount);
  }

  refresh(): void {
    this.loadData();
  }
}
