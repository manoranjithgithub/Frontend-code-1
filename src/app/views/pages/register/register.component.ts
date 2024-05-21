import { Component, OnInit } from '@angular/core';
import { IconDirective } from '@coreui/icons-angular';
import { ContainerComponent, RowComponent, ColComponent, TextColorDirective, CardComponent, CardBodyComponent, FormDirective, InputGroupComponent, InputGroupTextDirective, FormControlDirective, ButtonDirective } from '@coreui/angular';
import { RouterLink, RouterOutlet,Router } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';


@Component({
    selector: 'app-register',
    templateUrl: './register.component.html',
    styleUrls: ['./register.component.scss'],
    standalone: true,
    imports: [ContainerComponent, RowComponent, ColComponent, TextColorDirective, CardComponent, CardBodyComponent, FormDirective, InputGroupComponent, InputGroupTextDirective, IconDirective, FormControlDirective, ButtonDirective,RouterLink, RouterOutlet, ReactiveFormsModule ]
})

export class RegisterComponent implements OnInit{

  registerForm !:FormGroup ;

  constructor(
    private fb: FormBuilder,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.registerForm = this.fb.group({
      userName:[''],
      Email:[''],
      registerPassword:[''],
      }
    );
  }

  createAccount(){
    if (this.registerForm.get('userName')?.value === 'dd' && this.registerForm.get('Email')?.value === 'dd34@gmail.com' && this.registerForm.get('registerPassword')?.value === 'Sri@4999'){
      this.router.navigate(['/environment']);
    }
  }

}
