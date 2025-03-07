import { Component, OnInit } from '@angular/core';
import { NgStyle, CommonModule } from '@angular/common';
import { IconDirective } from '@coreui/icons-angular';
import { ContainerComponent, RowComponent, ColComponent, CardGroupComponent, TextColorDirective, CardComponent, CardBodyComponent, FormDirective, InputGroupComponent, InputGroupTextDirective, FormControlDirective, ButtonDirective } from '@coreui/angular';
import { RouterLink, RouterOutlet, Router } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { ToastrService } from 'ngx-toastr';
import { HttpService } from '../../core/services/http-service.service';
import { CasdoorService } from '../../core/services/casdoor.service';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

@Component({
  selector: 'app-login',
  standalone: true,
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
  imports: [RouterLink, RouterOutlet, ContainerComponent, RowComponent, ColComponent, CardGroupComponent, TextColorDirective, CardComponent, CardBodyComponent, FormDirective, InputGroupComponent, InputGroupTextDirective, IconDirective, FormControlDirective, ButtonDirective, NgStyle, CommonModule, ReactiveFormsModule, HttpClientModule],
  providers: [HttpService]
})
export class LoginComponent implements OnInit {

  loginForm !: FormGroup;
  casdoorUrl: SafeResourceUrl;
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
  }

  ngOnInit(): void {
    // this.loginForm = this.fb.group({
    //   userName: ['', [Validators.required]],
    //   passWord: ['', [Validators.required, Validators.minLength(4)]]
    // }
    // );
    if (window.location.href.indexOf('code') !== -1) {
      if (!sessionStorage.getItem('token')) {

        // this.casdoorService.geAccesssToken().then((res: any) => {
        //   sessionStorage.setItem('token', res.token);
        //   // this.setTokenReceived(true);

        //   // this.getInfo().then((res) => this.setInfo(res));
        // });
      }
    }

    // if (sessionStorage.getItem('token')) {
    //   this.getInfo().then((res) => this.setInfo(res));
    // }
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

}

