import { Component } from '@angular/core';
import { CardBodyComponent,CardComponent,CardGroupComponent} from '@coreui/angular';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-deployment-secrets',
  standalone: true,
  imports: [CardBodyComponent,CardComponent,CardGroupComponent, ReactiveFormsModule],
  templateUrl: './deployment-secrets.component.html',
  styleUrl: './deployment-secrets.component.scss'
})

export class DeploymentSecretsComponent {

  secretForm: FormGroup;
  secretsList: { name: string; value: string }[] = [];

  constructor(private fb: FormBuilder) {
    this.secretForm = this.fb.group({
      variableName: ['', Validators.required],
      variableValue: ['', Validators.required]
    });
  }

  addSecret() {
    if (this.secretForm.valid) {
      this.secretsList.push({
        name: this.secretForm.value.variableName,
        value: this.secretForm.value.variableValue
      });
      this.secretForm.reset(); 
    }
    console.log(this.secretsList);
  }
}
