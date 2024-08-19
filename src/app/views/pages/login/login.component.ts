import { Component, OnInit } from '@angular/core';
import { NgStyle, CommonModule } from '@angular/common';
import { IconDirective } from '@coreui/icons-angular';
import { ContainerComponent, RowComponent, ColComponent, CardGroupComponent, TextColorDirective, CardComponent, CardBodyComponent, FormDirective, InputGroupComponent, InputGroupTextDirective, FormControlDirective, ButtonDirective } from '@coreui/angular';
import { RouterLink, RouterOutlet,Router } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import {  ToastrService } from 'ngx-toastr';


@Component({
    selector: 'app-login',
    templateUrl: './login.component.html',
    styleUrls: ['./login.component.scss'],
    standalone: true,
    imports: [RouterLink, RouterOutlet,ContainerComponent, RowComponent, ColComponent, CardGroupComponent, TextColorDirective, CardComponent, CardBodyComponent, FormDirective, InputGroupComponent, InputGroupTextDirective, IconDirective, FormControlDirective, ButtonDirective, NgStyle ,CommonModule ,ReactiveFormsModule, HttpClientModule ]
})
export class LoginComponent implements OnInit {

  loginForm !:FormGroup ;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private http: HttpClient,
    private toaster:ToastrService
  ) { }

  ngOnInit(): void {
    this.loginForm = this.fb.group({
      userName:['',[Validators.required]],
      passWord:['',[Validators.required, Validators.minLength(4)]]
      }
    );
  }

  login(){

    if (this.loginForm.valid) {
      const userName = this.loginForm.get('userName')?.value;
      const passWord = this.loginForm.get('passWord')?.value;

      this.http.post('https://api-gateway.paas-dev.paas.dilligentech.com/core/login', {
        email: userName,
        password: passWord
      }).subscribe({
        next: (response:any) => {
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
}

