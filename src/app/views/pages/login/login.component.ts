import { Component, OnInit } from '@angular/core';
import { NgStyle, CommonModule } from '@angular/common';
import { IconDirective } from '@coreui/icons-angular';
import { ContainerComponent, RowComponent, ColComponent, CardGroupComponent, TextColorDirective, CardComponent, CardBodyComponent, FormDirective, InputGroupComponent, InputGroupTextDirective, FormControlDirective, ButtonDirective } from '@coreui/angular';
import { RouterLink, RouterOutlet,Router } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClient, HttpClientModule } from '@angular/common/http';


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
    private http: HttpClient
  ) { }

  ngOnInit(): void {
    this.loginForm = this.fb.group({
      userName:['',[Validators.required, Validators.email]],
      passWord:['',[Validators.required, Validators.minLength(6)]]
      }
    );
  }

  login(){

    if (this.loginForm.valid) {
      const userName = this.loginForm.get('userName')?.value;
      const passWord = this.loginForm.get('passWord')?.value;

      this.http.post('http://localhost:8103/login', {
        email: userName,
        password: passWord
      }).subscribe({
        next: (response) => {
          // Handle successful response here
          console.log('Login successful', response);
          this.router.navigate(['/environment']);
        },
        error: (error) => {
          // Handle error response here
          console.error('Login failed', error);
          alert('Invalid username or password');
        }
      });
    } else {
      this.loginForm.markAllAsTouched();
    }
  }
}

