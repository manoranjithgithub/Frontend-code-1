import { Component, OnInit } from '@angular/core';
import { RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, FormArray, Validators, ReactiveFormsModule, FormControl } from '@angular/forms';
import {
  AccordionButtonDirective,
  AccordionComponent,
  AccordionItemComponent,
  TemplateIdDirective,
  CalloutComponent,
  DropdownComponent,
  DropdownItemDirective,
  DropdownMenuDirective,
  DropdownToggleDirective,
} from '@coreui/angular';
import { currentUsageFields,estimatedUsageFields } from '../../../core/constants/usage.fields.constants';
import { userList } from '../../../core//constants/user-list.constants'
import { Integrations } from '../../../core/constants/integrations.constant';
import { Environments } from '../../../core/constants/environments.constant';
import { Preferencedata } from '../../../core/constants/preference-data.constant';

@Component({
  selector: 'app-project-preference',
  standalone: true,
  imports: [RouterModule, AccordionButtonDirective, AccordionComponent, AccordionItemComponent, TemplateIdDirective,
    CalloutComponent, CommonModule, FormsModule, DropdownComponent, DropdownItemDirective, DropdownMenuDirective,
    DropdownToggleDirective, ReactiveFormsModule,
  ],
  templateUrl: './project-preference.component.html',
  styleUrl: './project-preference.component.scss'
})

export class ProjectPreferenceComponent implements OnInit {
  generalSettingForm!: FormGroup;
  emailIDForm!: FormGroup;
  usageForm!: FormGroup;
  preferencesForm!: FormGroup;

  isGeneralEditMode = false;
  isUsageEditMode = false;

  currentUsageFields = currentUsageFields;
  estimatedUsageFields = estimatedUsageFields;
  userList = userList;
  integrations = Integrations;
  environments = Environments;
  preferenceData = Preferencedata;

  constructor(private fb: FormBuilder) {}

  ngOnInit() {
    this.emailIDForm = this.fb.group({
      rules: this.fb.array([]),
    });
    this.addEmail();

    this.generalSettingForm = this.fb.group({
      projectName: "CoreCredit",
      projectId: "5749-fediirowi-3827-dddkdko",
      description: "Deploying the latest version of the web application to the production environment. This release includes performance optimizations, bug fixes, and updated UI components.",
    });

    this.preferencesForm = this.fb.group({
      usage: [this.preferenceData.usage],
      billing: [this.preferenceData.billing],
      deployments: [this.preferenceData.deployments],
      errors: [this.preferenceData.errors]
    });

    this.usageForm = this.fb.group({
      memoryUsage: new FormControl('0.00'),
      cpuUsageCurrent: new FormControl('0.00'),
      networkEgressCurrent: new FormControl('0.00'),
      volumeUsageCurrent: new FormControl('0.00'),
      cpuUsageEstimated: new FormControl('0.00'),
      volumeUsageEstimated: new FormControl('0.00'),
      networkEgressEstimated: new FormControl('0.00'),
      storageUsageEstimated: new FormControl('0.00')
    });
  }

  saveGeneralChanges() {
    console.log('Saved values:', this.generalSettingForm.value);
    this.isGeneralEditMode = false;
  }

  toggleGeneralEditMode() {
    this.isGeneralEditMode = !this.isGeneralEditMode;
  }

  get projectNameControl(): FormControl {
    return this.generalSettingForm.get('projectName') as FormControl;
  }

  get projectIdControl(): FormControl {
    return this.generalSettingForm.get('projectId') as FormControl;
  }

  get descriptionControl(): FormControl {
    return this.generalSettingForm.get('description') as FormControl;
  }

  saveUsageChanges() {
    this.isUsageEditMode = false;
  }

  saveChanges() {
    this.isGeneralEditMode = false;
  }

  get rulesFormArray(): FormArray {
    return this.emailIDForm.get('rules') as FormArray;
  }

  createRule(): FormGroup {
    return this.fb.group({
      emailID: ['', Validators.required]
    });
  }

  addEmail(): void {
    this.rulesFormArray.push(this.createRule());
  }

  removeEmail(index: number): void {
    this.rulesFormArray.removeAt(index);
  }

}