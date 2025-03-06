import { Component, OnInit} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormGroup, Validators, ReactiveFormsModule, FormsModule, FormBuilder } from '@angular/forms';
import { RowComponent, ColComponent, TextColorDirective, CardComponent, CardHeaderComponent, CardBodyComponent, FormDirective, FormLabelDirective, FormControlDirective, FormFeedbackComponent, InputGroupComponent, InputGroupTextDirective, FormSelectDirective, FormCheckComponent, FormCheckInputDirective, FormCheckLabelDirective, ButtonDirective, ListGroupDirective, ListGroupItemDirective } from '@coreui/angular';
import { DeploymentsService } from '../../shared/services/deployments.service';
@Component({
  selector: 'app-account',
  standalone: true,
  imports: [RowComponent, ColComponent, TextColorDirective, CardComponent, CardHeaderComponent, CardBodyComponent, ReactiveFormsModule, FormsModule, FormDirective, FormLabelDirective, FormControlDirective, FormFeedbackComponent, InputGroupComponent, InputGroupTextDirective, FormSelectDirective, FormCheckComponent, FormCheckInputDirective, FormCheckLabelDirective, ButtonDirective, ListGroupDirective, ListGroupItemDirective, CommonModule],
  providers : [DeploymentsService],
  templateUrl: './account.component.html',
  styleUrl: './account.component.scss'
})
export class AccountComponent implements OnInit{
  submitted = false;
  accountForm!: FormGroup;
  avatarPreview: string = '';
  accountData: any;
  constructor(private fb: FormBuilder, private http: DeploymentsService) {  }
  ngOnInit(): void {

    this.http.getAccountInfo().subscribe((res: any) => {

       this.accountData = res.data;
       console.log('AccountInfoData',  this.accountData)

       if(this.accountData){
        this.accountForm.patchValue({
          name: this.accountData.name,
          email: this.accountData.email,
          userName: this.accountData.userName,
          avatar: this.accountData.avatar
        })
        this.avatarPreview = this.accountData.avatar;
      }
  })
    this.initializeForm();
  }

  isInvalid(controlName: string): boolean {
    const control = this.accountForm.get(controlName);
    return control ? control.invalid && (control.dirty || control.touched) : false;
  }

  onSubmit(): void {
    this.submitted = true;
    if (this.accountForm.invalid) return;
  }

  initializeForm(): void {
    this.accountForm = this.fb.group({
      name: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      userName: ['', Validators.required],
      avatar: ['', Validators.required],
    });
  }

  updateAvatarPreview(): void {
    this.avatarPreview = this.accountForm.get('avatar')?.value;
  }

}