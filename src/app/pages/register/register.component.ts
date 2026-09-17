import { AfterViewInit, Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterOutlet, Router, ActivatedRoute } from '@angular/router';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { UserService } from '../../core/services/user.service';
import { ToastrService } from 'ngx-toastr';
import { VALIDATION_REGEX } from '../../core/constants/validation-regex.constant';
import { togglePasswordField } from '../../shared/helpers/password.helper';
import { NgxMaterialIntlTelInputComponent } from 'ngx-material-intl-tel-input';
import { environment } from '../../../environments/environment';

declare global {
  interface Window {
    turnstile?: {
      render: (container: HTMLElement, options: Record<string, unknown>) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId?: string) => void;
    };
  }
}

@Component({
  selector: 'app-register',
  standalone: true,
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.scss'],
  imports: [RouterLink, RouterOutlet, CommonModule, ReactiveFormsModule,NgxMaterialIntlTelInputComponent]
})

export class RegisterComponent implements OnInit, AfterViewInit {

  registrationForm !: FormGroup;
  submitted: boolean = false;
  isRegistrationSuccess: boolean = false;
  showPassword: boolean = false;
  currentUrl: string = '';
  successMessage: string = '';
  loading: boolean = false;
  visiblePasswordFields = new Set<string>();
  createdBy: string | null = null;
  businessLeadFormMessage: string = 'Business account required\nPlease submit the lead form to request a business account.';
  phoneControl = new FormControl<string>('');
  phoneTextLabels = {
    mainLabel: '',
    codePlaceholder: '',
    searchPlaceholderLabel: 'Search',
    noEntriesFoundLabel: 'No countries found',
    nationalNumberLabel: '',
    hintLabel: '',
    invalidNumberError: '',
    requiredError: ''
  };
  @ViewChild(NgxMaterialIntlTelInputComponent)
  phoneInputComponent!: NgxMaterialIntlTelInputComponent;
  @ViewChild('turnstileContainer')
  turnstileContainer!: ElementRef<HTMLElement>;
  turnstileSiteKey = environment.turnstileSiteKey;
  turnstileToken: string = '';
  private turnstileWidgetId: string | undefined;


  constructor(
    private fb: FormBuilder,
    private http: UserService,
    private router: Router,
    private toaster: ToastrService,
    private ac: ActivatedRoute,
  ) {
    this.registrationForm = this.fb.group({
      type: ['individual', Validators.required],
      phone: this.phoneControl,
      orgName: ['nimbuz', [Validators.required, Validators.pattern(/^[a-z0-9-]+$/)]],
      username: ['', [Validators.required, Validators.pattern(VALIDATION_REGEX.USERNAME)]],
      password: ['', [Validators.required, Validators.pattern(VALIDATION_REGEX.NEW_PASSWORD)]],
      email: ['', [Validators.required, Validators.email]],
      terms: [false],
      refNote: ['']
    });
  }

  passwordMatchValidator(form: FormGroup) {
    const password = form.get('password');
    const confirmPassword = form.get('confirmPassword');
    if (!password || !confirmPassword) {
      return null;
    }
    if (confirmPassword.value && password.value !== confirmPassword.value) {
      confirmPassword.setErrors({ passwordMismatch: true });
      return { passwordMismatch: true };
    }
    if (confirmPassword.hasError('passwordMismatch')) {
      const errors = confirmPassword.errors;
      delete errors!['passwordMismatch'];
      confirmPassword.setErrors(Object.keys(errors!).length ? errors : null);
    }

    return null;
  }

  ngOnInit(): void {
    this.ac.queryParams.subscribe(params => {
      this.registrationForm.get('type')?.setValue(params['type'] || 'individual');
      this.createdBy = params['createdBy'] || null;
    });
    this.currentUrl = this.router.url;
    this.registrationForm.get('terms')?.setValidators(Validators.requiredTrue);

    this.registrationForm.get('type')?.valueChanges.subscribe((typeValue) => {
      if (typeValue === 'individual') {
        this.registrationForm.get('orgName')?.setValue('nimbuz');
      } else {
        this.registrationForm.get('orgName')?.reset('');
      }
    });

    if (this.registrationForm.get('type')?.value === 'individual') {
      this.registrationForm.get('orgName')?.setValue('nimbuz');
    }
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      const phoneInput = this.phoneInputComponent;
      phoneInput.allCountries.forEach((country) => {
        country.name = country.name.replace(/\s*\([^)]*\)\s*/g, '');
      });
      phoneInput.filteredCountries.next(phoneInput.allCountries);

      this.phoneControl.addValidators((control) => {
        if (!control.value) {
          return null;
        }

        try {
          const parsedNumber = phoneInput.phoneNumberUtil.parse(control.value);
          return phoneInput.phoneNumberUtil.isValidNumber(parsedNumber)
            ? null
            : { invalidNumber: true };
        } catch {
          return { invalidNumber: true };
        }
      });
      this.phoneControl.updateValueAndValidity();
    });

    this.renderTurnstile();
  }

  private renderTurnstile(): void {
    if (!window.turnstile) {
      setTimeout(() => this.renderTurnstile(), 100);
      return;
    }

    this.turnstileWidgetId = window.turnstile.render(this.turnstileContainer.nativeElement, {
      sitekey: this.turnstileSiteKey,
      callback: (token: string) => {
        this.turnstileToken = token;
      },
      'expired-callback': () => {
        this.turnstileToken = '';
      },
      'error-callback': () => {
        this.turnstileToken = '';
      },
    });
  }

  onSubmit(): void {
    this.submitted = true;

    // Honeypot filled: likely a bot. Fake success so it gets no signal to adapt.
    if (this.registrationForm.get('refNote')?.value) {
      this.handleSuccess();
      return;
    }

    if (this.registrationForm.get('type')?.value === 'business') {
      this.toaster.error(this.businessLeadFormMessage);
      return;
    }

    if (this.registrationForm.invalid) return;

    if (!this.turnstileToken) {
      this.toaster.error('Please complete the verification challenge.');
      return;
    }

    this.loading = true;
    const { terms, refNote, ...formPayload } = this.registrationForm.value;
    delete formPayload.phone;
    const phoneNumber = this.phoneInputComponent.telForm.controls.numberControl.value || '';
    const selectedCountry = phoneNumber
      ? this.phoneInputComponent.prefixCtrl.value?.iso2?.toUpperCase() || 'IN'
      : '';
    const finalPayload = {
      ...formPayload,
      phoneNumber,
      country: selectedCountry,
      turnstileToken: this.turnstileToken
    };
    // const apiCall = this.isPasswordReset
    //   ? this.http.forgotPassword(finalPayload)
    //   : this.http.register(finalPayload);


    this.http.register(finalPayload).subscribe({
      next: () => {
        this.handleSuccess();
      },
      error: (error) => {
        this.handleError(error);
      },
    });
  }

  private handleSuccess(): void {
    this.loading = false;
    this.isRegistrationSuccess = true;

    this.successMessage = `Registration Successful!
Thank you for registering with us.
We've sent verification details to your registered email address. Please follow the instructions to log in.` ;
  }

  private handleError(error: any): void {
    this.loading = false;
    this.isRegistrationSuccess = false;

    if (this.turnstileWidgetId) {
      window.turnstile?.reset(this.turnstileWidgetId);
    }
    this.turnstileToken = '';

    const message = error?.error?.error?.message || 'Something went wrong';
    this.toaster.error(message);
  }


  togglePasswordVisibility(field: string): void {
    togglePasswordField(this.visiblePasswordFields, field);
  }
}