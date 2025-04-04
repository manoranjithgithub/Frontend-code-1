import { Component } from '@angular/core';
import { FormGroup, Validators, ReactiveFormsModule, FormsModule, FormBuilder, FormArray } from '@angular/forms';
import { AccordionButtonDirective, AccordionComponent, AccordionItemComponent, TemplateIdDirective, CalloutComponent } from '@coreui/angular';
import { DeploymentsService } from '../deployment.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-environment-variables',
  standalone: true,
  imports: [AccordionButtonDirective, AccordionComponent, AccordionItemComponent, TemplateIdDirective, CommonModule, ReactiveFormsModule, FormsModule, CalloutComponent],
  templateUrl: './environment-variables.component.html',
  styleUrl: './environment-variables.component.scss'
})
export class EnvironmentVariablesComponent {
  newVariableForm!: FormGroup;
  showNewVariableForm: boolean = false;
  newVariables: any = [];

  constructor(private fb: FormBuilder, private deploymentsService: DeploymentsService) { }

  ngOnInit() {
    this.newVariableForm = this.fb.group({
      rules: this.fb.array([]),
    });
  }

  get rulesFormArray(): FormArray {
    return this.newVariableForm.get('rules') as FormArray;
  }

  createRule(): FormGroup {
    return this.fb.group({
      name: ['', Validators.required],
      value: ['', Validators.required],
    });
  }

  addRule(): void {
    this.rulesFormArray.push(this.createRule());
  }

  removeRule(index: number): void {
    this.rulesFormArray.removeAt(index);
  }

  addNewVariableForm(): void {
    this.showNewVariableForm = !this.showNewVariableForm;
    if (this.showNewVariableForm) {
      this.rulesFormArray.clear();
      this.addRule();
    }
  }

  addVariable() {
    if (this.newVariableForm.valid) {
      this.newVariableForm.value.rules.forEach((rule: any) => {
        const newVar = {
          EnvVariable: rule.name,
          Value: rule.value
        };
        this.newVariables.push(newVar);
        console.log('New Variable Data:', newVar);
      });
    }
  }

}
