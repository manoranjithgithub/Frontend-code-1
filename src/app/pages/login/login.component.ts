import { Component, OnInit } from '@angular/core';
import { NgStyle, CommonModule } from '@angular/common';
import { RouterLink, RouterOutlet, Router } from '@angular/router';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { ToastrService } from 'ngx-toastr';
import { HttpService } from '../../core/services/http-service.service';
import { CasdoorService } from '../../core/services/casdoor.service';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-login',
  standalone: true,
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
  imports: [RouterLink, RouterOutlet, CommonModule, FormsModule, ReactiveFormsModule],
  providers: [HttpService]
})
export class LoginComponent implements OnInit {

  loginForm !: FormGroup;
  casdoorUrl: SafeResourceUrl;
  registrationForm: FormGroup;

  showOrgInput = false;
  orgName = '';
  submitted: boolean = false;
  isRegistrationSuccess: boolean = false;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private http: HttpClient,
    private toaster: ToastrService,
    private httpService: HttpService,
    private casdoorService: CasdoorService,
    private sanitizer: DomSanitizer
  ) {
    const rawUrl = `https://casdoor.dev.nimbuz.cloud/login/oauth/authorize?client_id=86de869cdf28f17b0e71&response_type=code&redirect_uri=http://localhost:4200/dashboard&scope=read&state=casdoor`;
    this.casdoorUrl = this.sanitizer.bypassSecurityTrustResourceUrl(rawUrl);
    this.registrationForm = this.fb.group({
      orgName: ['', [Validators.required, Validators.pattern(/^[a-z0-9-]+$/)]],
      username: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', Validators.required],
      address: ['', Validators.required],
      terms: [false, Validators.requiredTrue]
    });
  }

  ngOnInit(): void {

    if (window.location.href.indexOf('code') !== -1) {
      if (!sessionStorage.getItem('token')) {

        // this.casdoorService.geAccesssToken().then((res: any) => {
        //   sessionStorage.setItem('token', res.token);
        //   // this.setTokenReceived(true);

        //   // this.getInfo().then((res) => this.setInfo(res));
        // });
      }
    }

  }

  login() {

    if (this.loginForm.valid) {
      const userName = this.loginForm.get('userName')?.value;
      const passWord = this.loginForm.get('passWord')?.value;

      this.httpService.post({ email: userName, password: passWord }).subscribe({
        next: (response: any) => {
          localStorage.setItem('accessToken', response.token)
          this.router.navigate(['/deployment']);
        },
        error: (error) => {
          console.error('Login failed', error);
          this.toaster.error('Invalid username or password')
        }
      });
    } else {
      this.loginForm.markAllAsTouched();
    }
  }
  Caslogin() {
    window.location.href = this.casdoorService.getLoginUrl();
  }
  signup(type: 'individual' | 'organization') {
    if (type === 'individual') {
      window.location.href = this.casdoorService.getLoginUrl();
    }
  }
  submitOrg() {
    if (!this.orgName.trim()) {
      return;
    }
    const url = `https://casdoor.dev.nimbuz.cloud/login/oauth/authorize?client_id=${this.orgName.trim()}&response_type=code&redirect_uri=https://app.dev.nimbuz.cloud/&scope=read&state=random_state`

    console.log('Organization name:', url);
    this.http.post(environment.userManagement, { orgName: this.orgName.trim() }).subscribe({
      next: (res: any) => {
        if (res.status.toLowerCase() === 'success') {
          window.location.href = url
        }
        this.resetOrgInput();
      },
      error: (err) => {
      },
    });
  }

  cancelOrg() {
    this.resetOrgInput();
  }

  private resetOrgInput() {
    this.showOrgInput = false;
    this.orgName = '';
  }

  onSubmit(): void {
    this.submitted = true;

    if (!this.registrationForm.valid) {
      this.registrationForm.markAllAsTouched();
      return
    }
    console.log(this.registrationForm.value);
    this.http.post(environment.userManagement, this.registrationForm.value).subscribe({
      next: (response) => {
        console.log('Registration successful', response);
        this.isRegistrationSuccess = true;
        // this.router.navigate(['/']).then(() => {
        // }).catch((navigationError) => {
        //   console.error('Navigation error:', navigationError);
        // });
      },
      error: (error) => {
        this.isRegistrationSuccess = false;
        console.error('Registration failed', error);
        alert('Registration failed: ' + (error.message || 'Unknown error'));
      }
    });
  }
}

