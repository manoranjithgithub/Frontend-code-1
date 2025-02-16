import { Component, OnInit } from '@angular/core';
import { NgStyle, CommonModule } from '@angular/common';
import { IconDirective } from '@coreui/icons-angular';
import { ContainerComponent, RowComponent, ColComponent,CardGroupComponent, TextColorDirective, CardComponent, CardBodyComponent, FormDirective, InputGroupComponent, InputGroupTextDirective, FormControlDirective, ButtonDirective } from '@coreui/angular';
import { RouterLink, RouterOutlet,Router } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClient, HttpClientModule } from '@angular/common/http';

@Component({
    selector: 'app-register',
    templateUrl: './register.component.html',
    styleUrls: ['./register.component.scss'],
    standalone: true,
    imports: [RouterLink, RouterOutlet,ContainerComponent, RowComponent, ColComponent, CardGroupComponent, TextColorDirective, CardComponent, CardBodyComponent, FormDirective, InputGroupComponent, InputGroupTextDirective, IconDirective, FormControlDirective, ButtonDirective, NgStyle ,CommonModule ,ReactiveFormsModule, HttpClientModule]
})

export class RegisterComponent implements OnInit{

  registerForm !:FormGroup ;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private http: HttpClient
  ) {}

  ngOnInit(): void {
    this.registerForm = this.fb.group({
      username:['',[Validators.required]],
      email:['',Validators.required],
      password:['',[Validators.required,Validators.minLength(4)]],
      }
    );
  }


  createAccount(){
    if (this.registerForm.valid) {
      console.log(this.registerForm.value);
      this.http.post('https://core.paas-dev.paas.dilligentech.com/signup', this.registerForm.value).subscribe({
        next: (response) => {
          console.log('Registration successful', response);
          this.router.navigate(['/login']).then(() => {
          }).catch((navigationError) => {
            console.error('Navigation error:', navigationError);
          });
        },
        error: (error) => {
          console.error('Registration failed', error);
          alert('Registration failed: ' + (error.message || 'Unknown error'));
        }
      });
    } else {
      console.log('Form is invalid. Marking all as touched...');
      this.registerForm.markAllAsTouched();
    }
  }
}