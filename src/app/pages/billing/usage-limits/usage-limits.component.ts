import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, ValidatorFn, AbstractControl, ValidationErrors } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { PricingsService } from '../pricing.service';
import { SharedService } from '../../../shared/services/shared.service';
import { ToastrService } from 'ngx-toastr';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ConfirmationModalComponent } from '../../../shared/components/modal/confirmation-modal/confirmation-modal.component';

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
  projectedMonthlySpend = 0;
  recipients: Recipient[] = [];
  editingRecipient: Recipient | null = null;

  loading = false;
  savingLimits = false;
  deletingBudget = false;
  addingRecipient = false;
  savingRecipient = false;

  isEditingDaily = false;
  isEditingMonthly = false;
  dailyLimitLoaded = 0;
  monthlyLimitLoaded = 0;
  hasExistingLimits = false;

  get canSaveBudget(): boolean {
    if (this.limitsForm.invalid || this.savingLimits || this.deletingBudget) {
      return false;
    }
    if (this.isEditingDaily || this.isEditingMonthly) {
      return true;
    }
    const { dailyLimit, monthlyLimit } = this.limitsForm.getRawValue();
    return (
      (dailyLimit === 0 && this.dailyLimitLoaded !== 0) ||
      (monthlyLimit === 0 && this.monthlyLimitLoaded !== 0) ||
      dailyLimit !== this.dailyLimitLoaded ||
      monthlyLimit !== this.monthlyLimitLoaded
    );
  }

  constructor(
    private fb: FormBuilder,
    private http: PricingsService,
    private sharedService: SharedService,
    private toastr: ToastrService,
    private modalService: NgbModal
  ) {
    this.initForms();
  }

  ngOnInit(): void {
    this.loadData();
    if (this.sharedService?.currencyChange$) {
      this.sharedService.currencyChange$.subscribe(() => {
        this.updateFormForActiveCurrency();
      });
    }
  }

  get currencySymbol(): string {
    return this.activeCurrency === 'INR' ? '₹' : '$';
  }

  get activeCurrency(): string {
    return (this.sharedService && typeof this.sharedService.getCurrency === 'function')
      ? (this.sharedService.getCurrency() || 'USD')
      : 'USD';
  }

  toTargetCurrency(usdAmount: number): number {
    if (usdAmount == null || isNaN(usdAmount)) return 0;
    if (!this.sharedService || typeof this.sharedService.convertAmount !== 'function') {
      return usdAmount;
    }
    const converted = this.sharedService.convertAmount(usdAmount, 'USD', this.activeCurrency);
    return Number(Number(converted || 0).toFixed(2));
  }

  toUsdCurrency(targetAmount: number): number {
    if (targetAmount == null || isNaN(targetAmount)) return 0;
    if (!this.sharedService || typeof this.sharedService.convertAmount !== 'function') {
      return targetAmount;
    }
    const converted = this.sharedService.convertAmount(targetAmount, this.activeCurrency, 'USD');
    return Number(Number(converted || 0).toFixed(2));
  }

  get displayDailyLimitUsd(): number {
    const formVal = Number(this.limitsForm?.get('dailyLimit')?.value) || 0;
    return this.toUsdCurrency(formVal);
  }

  get displayMonthlyLimitUsd(): number {
    const formVal = Number(this.limitsForm?.get('monthlyLimit')?.value) || 0;
    return this.toUsdCurrency(formVal);
  }

  private updateFormForActiveCurrency(): void {
    if (!this.isEditingDaily) {
      this.limitsForm.get('dailyLimit')?.setValue(this.toTargetCurrency(this.dailyLimitLoaded), { emitEvent: false });
    }
    if (!this.isEditingMonthly) {
      this.limitsForm.get('monthlyLimit')?.setValue(this.toTargetCurrency(this.monthlyLimitLoaded), { emitEvent: false });
    }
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

  private getDailyDateRange(): { from: string; to: string } {
    const now = new Date();
    const from = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0).toISOString();
    const to = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).toISOString();
    return { from, to };
  }

  private getMonthlyDateRange(): { from: string; to: string } {
    const now = new Date();
    const from = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0).toISOString();
    const to = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999).toISOString();
    return { from, to };
  }

  loadData(): void {
    const accountId = localStorage.getItem('accountId') || '';
    if (!accountId) return;

    const dailyRange = this.getDailyDateRange();
    const monthlyRange = this.getMonthlyDateRange();

    this.loading = true;
    forkJoin([
      this.http.getAccountBudget(accountId).pipe(catchError(() => of(null))),
      this.http.getCostByService(accountId, dailyRange.from, dailyRange.to).pipe(catchError(() => of(null))),
      this.http.getCostByService(accountId, monthlyRange.from, monthlyRange.to).pipe(catchError(() => of(null))),
      this.http.getNotificationRecipients(accountId).pipe(catchError(() => of(null))),
      this.http.getCostForecast(accountId).pipe(catchError(() => of(null)))
    ]).subscribe({
      next: ([budgetRes, dailyCostRes, monthlyCostRes, recipientsRes, forecastRes]: [any, any, any, any, any]) => {
        const budgetData = budgetRes?.data ?? budgetRes;
        if (budgetData && typeof budgetData === 'object' && (budgetData.id || budgetData.dailyBudget !== undefined || budgetData.monthlyBudget !== undefined || budgetData.daily_budget !== undefined || budgetData.monthly_budget !== undefined)) {
          this.hasExistingLimits = true;
          this.dailyLimitLoaded = Number(budgetData.dailyBudget ?? budgetData.daily_budget) || 0;
          this.monthlyLimitLoaded = Number(budgetData.monthlyBudget ?? budgetData.monthly_budget) || 0;
        } else {
          this.hasExistingLimits = false;
          this.dailyLimitLoaded = 0;
          this.monthlyLimitLoaded = 0;
        }

        this.limitsForm.patchValue({
          dailyLimit: this.toTargetCurrency(this.dailyLimitLoaded),
          monthlyLimit: this.toTargetCurrency(this.monthlyLimitLoaded)
        });

        const dailyCost = dailyCostRes?.data?.totalCost ?? dailyCostRes?.data?.total_cost ?? dailyCostRes?.totalCost ?? 0;
        const monthlyCost = monthlyCostRes?.data?.totalCost ?? monthlyCostRes?.data?.total_cost ?? monthlyCostRes?.totalCost ?? 0;
        this.currentDailyUsage = Number(dailyCost) || 0;
        this.currentMonthlyUsage = Number(monthlyCost) || 0;

        const forecastData = forecastRes?.data ?? forecastRes;
        const projectionList = forecastData?.projection_mtd_rich;
        if (Array.isArray(projectionList) && projectionList.length > 0) {
          const blended = projectionList[0]?.projected_total?.blended;
          this.projectedMonthlySpend = blended != null && !isNaN(Number(blended)) ? Number(blended) : 0;
        } else if (forecastData?.projected_total?.blended != null) {
          this.projectedMonthlySpend = Number(forecastData.projected_total.blended) || 0;
        } else {
          this.projectedMonthlySpend = 0;
        }

        const recData = recipientsRes?.data ?? recipientsRes;
        if (Array.isArray(recData)) {
          this.recipients = recData;
          this.updateRecipientFormValidators();
        }
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading budget limits data:', err);
        this.toastr.error('Failed to load budget data');
        this.loading = false;
      }
    });
  }

  onSaveLimits(): void {
    if (this.limitsForm.invalid) return;

    const accountId = localStorage.getItem('accountId') || '';
    if (!accountId) return;

    this.savingLimits = true;
    const { dailyLimit, monthlyLimit } = this.limitsForm.getRawValue();
    const dailyLimitUsd = this.toUsdCurrency(dailyLimit);
    const monthlyLimitUsd = this.toUsdCurrency(monthlyLimit);

    const apiCall = this.hasExistingLimits
      ? this.http.updateAccountBudget(accountId, dailyLimitUsd, monthlyLimitUsd)
      : this.http.createAccountBudget(accountId, dailyLimitUsd, monthlyLimitUsd);

    apiCall.subscribe({
      next: (res: any) => {
        const responseData = res?.data ?? res;
        if (res?.status === 'success' || res?.success || res) {
          this.toastr.success(res?.message || 'Account budget limits updated successfully');
          this.hasExistingLimits = true;
          const returnedDaily = responseData.dailyBudget ?? responseData.daily_budget;
          const returnedMonthly = responseData.monthlyBudget ?? responseData.monthly_budget;
          this.dailyLimitLoaded = returnedDaily != null && !isNaN(Number(returnedDaily))
            ? Number(returnedDaily)
            : dailyLimitUsd;
          this.monthlyLimitLoaded = returnedMonthly != null && !isNaN(Number(returnedMonthly))
            ? Number(returnedMonthly)
            : monthlyLimitUsd;
          this.limitsForm.patchValue({
            dailyLimit: this.toTargetCurrency(this.dailyLimitLoaded),
            monthlyLimit: this.toTargetCurrency(this.monthlyLimitLoaded)
          });
          this.isEditingDaily = false;
          this.isEditingMonthly = false;
          this.limitsForm.get('dailyLimit')?.disable();
          this.limitsForm.get('monthlyLimit')?.disable();
          this.limitsSaved.emit();
        }
        this.savingLimits = false;
      },
      error: (err: any) => {
        console.error('Error updating usage limits:', err);
        this.toastr.error(err.message || 'Failed to update usage limits');
        this.savingLimits = false;
      }
    });
  }

  onDeleteBudget(): void {
    if (this.deletingBudget || !this.hasExistingLimits) return;

    const accountId = localStorage.getItem('accountId') || '';
    if (!accountId) return;

    const modalRef = this.modalService.open(ConfirmationModalComponent);
    modalRef.componentInstance.selectedItem = 'Account Budget';
    modalRef.componentInstance.message = 'Are you sure you want to delete the configured account budget?';

    modalRef.result.then((result) => {
      if (!result) return;

      this.deletingBudget = true;
      this.http.deleteAccountBudget(accountId).subscribe({
        next: (res: any) => {
          if (res?.status === 'success' || res?.success || res) {
            this.toastr.success(res?.message || 'Budget deleted successfully');
            this.hasExistingLimits = false;
            this.dailyLimitLoaded = 0;
            this.monthlyLimitLoaded = 0;
            this.isEditingDaily = false;
            this.isEditingMonthly = false;
            this.limitsForm.patchValue({
              dailyLimit: 0,
              monthlyLimit: 0
            });
            this.limitsForm.get('dailyLimit')?.disable();
            this.limitsForm.get('monthlyLimit')?.disable();
            this.limitsSaved.emit();
          }
          this.deletingBudget = false;
        },
        error: (err: any) => {
          console.error('Error deleting budget:', err);
          this.toastr.error(err.message || 'Failed to delete budget');
          this.deletingBudget = false;
        }
      });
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
      this.limitsForm.get('dailyLimit')?.setValue(0);
      this.limitsForm.get('dailyLimit')?.disable();
    } else {
      this.isEditingMonthly = false;
      this.limitsForm.get('monthlyLimit')?.setValue(0);
      this.limitsForm.get('monthlyLimit')?.disable();
    }
  }

  clearBudget(field: 'daily' | 'monthly'): void {
    if (field === 'daily') {
      this.isEditingDaily = false;
      this.limitsForm.get('dailyLimit')?.setValue(0);
      this.limitsForm.get('dailyLimit')?.disable();
    } else {
      this.isEditingMonthly = false;
      this.limitsForm.get('monthlyLimit')?.setValue(0);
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

  fetchRecipients(accountId: string): void {
    this.http.getNotificationRecipients(accountId).subscribe({
      next: (res: any) => {
        const recData = res?.data ?? res;
        if (Array.isArray(recData)) {
          this.recipients = recData;
        } else if (recData?.data && Array.isArray(recData.data)) {
          this.recipients = recData.data;
        }
        this.updateRecipientFormValidators();
      },
      error: (err) => {
        console.error('Error fetching notification recipients:', err);
      }
    });
  }

  onSaveRecipient(): void {
    if (this.recipientForm.invalid) return;

    const accountId = localStorage.getItem('accountId') || '';
    if (!accountId) return;

    const email = this.recipientForm.value.newEmail.trim();

    if (this.editingRecipient) {
      this.savingRecipient = true;
      const recipientId = this.editingRecipient.id || (this.editingRecipient as any)._id || email;
      this.http.updateNotificationRecipient(recipientId, email).subscribe({
        next: (res: any) => {
          if (res?.success || res?.status || res) {
            this.toastr.success('Recipient updated successfully');
            this.editingRecipient = null;
            this.recipientForm.reset();
            this.fetchRecipients(accountId);
          }
          this.savingRecipient = false;
        },
        error: (err: any) => {
          console.error('Error updating recipient:', err);
          this.toastr.error(err.message || 'Failed to update recipient');
          this.savingRecipient = false;
        }
      });
    } else {
      this.addingRecipient = true;
      this.http.addNotificationRecipient(accountId, email).subscribe({
        next: (res: any) => {
          if (res?.success || res?.status || res) {
            this.toastr.success('Recipient added successfully');
            this.recipientForm.reset();
            this.fetchRecipients(accountId);
          }
          this.addingRecipient = false;
        },
        error: (err: any) => {
          console.error('Error adding recipient:', err);
          this.toastr.error(err.message || 'Failed to add recipient');
          this.addingRecipient = false;
        }
      });
    }
  }

  onDeleteRecipient(target: string | Recipient): void {
    const accountId = localStorage.getItem('accountId') || '';
    if (!accountId) return;

    let targetId = '';
    let targetEmail = '';

    if (typeof target === 'string') {
      targetEmail = target;
      const found = this.recipients.find((r) => r.email.toLowerCase() === target.toLowerCase() || r.id === target);
      targetId = found?.id || (found as any)?._id || target;
    } else {
      targetId = target.id || (target as any)._id || target.email;
      targetEmail = target.email;
    }

    this.http.deleteNotificationRecipient(targetId).subscribe({
      next: (res: any) => {
        if (res?.success || res?.status || res) {
          if (this.editingRecipient && (this.editingRecipient.id === targetId || this.editingRecipient.email.toLowerCase() === targetEmail.toLowerCase())) {
            this.onCancelEdit();
          }
          this.toastr.success('Recipient removed successfully');
          this.fetchRecipients(accountId);
        }
      },
      error: (err: any) => {
        console.error('Error deleting recipient:', err);
        this.toastr.error(err.message || 'Failed to remove recipient');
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
    if (!this.hasExistingLimits) return 0;
    const limitUsd = this.displayDailyLimitUsd;
    if (limitUsd <= 0) return 0;
    return Math.min(100, (this.currentDailyUsage / limitUsd) * 100);
  }

  get isDailyExceeded(): boolean {
    if (!this.hasExistingLimits) return false;
    const limitUsd = this.displayDailyLimitUsd;
    return limitUsd > 0 && this.currentDailyUsage > limitUsd;
  }

  get monthlyProgressPercent(): number {
    if (!this.hasExistingLimits) return 0;
    const limitUsd = this.displayMonthlyLimitUsd;
    if (limitUsd <= 0) return 0;
    return Math.min(100, (this.currentMonthlyUsage / limitUsd) * 100);
  }

  get isMonthlyExceeded(): boolean {
    if (!this.hasExistingLimits) return false;
    const limitUsd = this.displayMonthlyLimitUsd;
    return limitUsd > 0 && this.currentMonthlyUsage > limitUsd;
  }

  formatMoney(amount: number): string {
    return this.sharedService.formatMoney(amount);
  }

  get forecastPillText(): string {
    if (!this.hasExistingLimits) {
      return 'Budget not set';
    }
    const monthlyLimitUsd = this.displayMonthlyLimitUsd || this.monthlyLimitLoaded || 0;
    if (monthlyLimitUsd <= 0) {
      return 'Budget not set';
    }
    if (this.projectedMonthlySpend > monthlyLimitUsd) {
      return 'Exceeds budget';
    }
    return 'Within budget';
  }

  get forecastPillClass(): string {
    if (!this.hasExistingLimits) {
      return 'pill-unset';
    }
    const monthlyLimitUsd = this.displayMonthlyLimitUsd || this.monthlyLimitLoaded || 0;
    if (monthlyLimitUsd <= 0) {
      return 'pill-unset';
    }
    if (this.projectedMonthlySpend > monthlyLimitUsd) {
      return 'pill-exceeded';
    }
    return 'pill-within';
  }

  get forecastPillIcon(): string {
    if (!this.hasExistingLimits) {
      return 'bi bi-info-circle';
    }
    const monthlyLimitUsd = this.displayMonthlyLimitUsd || this.monthlyLimitLoaded || 0;
    if (monthlyLimitUsd <= 0) {
      return 'bi bi-info-circle';
    }
    if (this.projectedMonthlySpend > monthlyLimitUsd) {
      return 'bi bi-exclamation-triangle-fill';
    }
    return 'bi bi-check-circle';
  }

  refresh(): void {
    this.loadData();
  }
}
