import { Component, OnInit } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router'
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { DeploymentsService } from '../../shared/services/deployments.service';
import { SharedService } from '../../shared/services/shared.service';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-environment',
  standalone: true,
  imports: [RouterLink, RouterOutlet, ReactiveFormsModule, CommonModule],
  providers: [DeploymentsService],
  templateUrl: './environment.component.html',
  styleUrl: './environment.component.scss'
})

export class EnvironmentComponent implements OnInit {
  tableTheme = 'ag-theme-alpine';
  isOpen: boolean = false;
  nameValidation : string  = "Name must contain alphabets & may contain hyphen. No special characters/numbers allowed.";
  regionOptions = [
    {
      name: 'ap-southeast-1(Singapore)',
      value: 'ap-southeast-1'
    }, {
      name: 'ap-south-1 (Mumbai)',
      value: 'ap-south-1'
    }, {
      name: 'us-central-1 (US)',
      value: 'us-central-1'
    }]

  environmentForm !: FormGroup;
  constructor(
    private fb: FormBuilder, private http: DeploymentsService, private shared: SharedService,
    private toaster: ToastrService, private router: Router
  ) {
    this.tableTheme = this.shared.getCookie('theme');
    this.isOpen = true;
  }

  ngOnInit(): void {
    this.environmentForm = this.fb.group({
      name: ['', [Validators.required,this.shared.isValidName()]],
      region: ['', Validators.required]
    })
  }

  createEnvironment() {
    if (this.environmentForm.valid) {
      this.http.createEnvironment(this.environmentForm.value).subscribe((res: any) => {
        if (res.success) {
          this.toaster.success("Environment created");
          this.router.navigate(['/deployment']);
          this.shared.setCookie('environment', JSON.stringify(res?.data),10);
          this.shared.emitEnvValueChange(res?.data);
        }
        else {
          this.toaster.error("Environment creation failed");
          console.error(res.message);
        }
      });
    }
  }

  cancel(){
    this.isOpen = false;
    this.router.navigate(['/deployment']);
  }
}
