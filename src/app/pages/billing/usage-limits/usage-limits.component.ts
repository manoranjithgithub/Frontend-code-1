import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, ValidatorFn, AbstractControl, ValidationErrors } from '@angular/forms';
import { forkJoin } from 'rxjs';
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

  loading = false;
  savingLimits = false;
  addingRecipient = false;
  isBusiness = false;
  activeSubTab: 'limits' | 'recipients' = 'limits';

  switchSubTab(tab: 'limits' | 'recipients'): void {
    this.activeSubTab = tab;
  }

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
      dailyLimit: [0, [Validators.required, Validators.min(0)]],
      monthlyLimit: [0, [Validators.required, Validators.min(0)]]
    });

    this.recipientForm = this.fb.group({
      newEmail: ['', [Validators.required, Validators.email, this.duplicateEmailValidator()]]
    });
  }

  loadData(): void {
    const accountId = localStorage.getItem('accountId') || '';
    if (!accountId) return;

    this.loading = true;
    forkJoin([
      this.http.getAccountUsageLimits(accountId),
      this.http.getNotificationRecipients(accountId)
    ]).subscribe({
      next: ([limitsRes, recipientsRes]) => {
        if (limitsRes.success && limitsRes.data) {
          this.limitsForm.patchValue({
            dailyLimit: limitsRes.data.dailyUsageLimit,
            monthlyLimit: limitsRes.data.monthlyUsageLimit
          });
          this.currentDailyUsage = limitsRes.data.currentDailyUsage;
          this.currentMonthlyUsage = limitsRes.data.currentMonthlyUsage;
        }
        if (recipientsRes.success && recipientsRes.data) {
          this.recipients = recipientsRes.data;
          this.updateRecipientFormValidators();
        }
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading usage limits data:', err);
        this.toastr.error('Failed to load usage limits data');
        this.loading = false;
      }
    });
  }

  onSaveLimits(): void {
    if (this.limitsForm.invalid) return;

    const accountId = localStorage.getItem('accountId') || '';
    if (!accountId) return;

    this.savingLimits = true;
    const { dailyLimit, monthlyLimit } = this.limitsForm.value;

    this.http.updateAccountUsageLimits(accountId, dailyLimit, monthlyLimit).subscribe({
      next: (res) => {
        if (res.success) {
          this.toastr.success('Account usage limits updated successfully');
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

  onAddRecipient(): void {
    if (this.recipientForm.invalid) return;

    const accountId = localStorage.getItem('accountId') || '';
    if (!accountId) return;

    this.addingRecipient = true;
    const email = this.recipientForm.value.newEmail.trim();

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

  onDeleteRecipient(email: string): void {
    const accountId = localStorage.getItem('accountId') || '';
    if (!accountId) return;

    this.http.deleteNotificationRecipient(accountId, email).subscribe({
      next: (res) => {
        if (res.success) {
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
        (r) => r.email.toLowerCase() === control.value.toLowerCase()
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
