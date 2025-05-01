import { Component } from '@angular/core';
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

@Component({
  selector: 'app-project-preference',
  standalone: true,
  imports: [RouterModule, AccordionButtonDirective, AccordionComponent, AccordionItemComponent, TemplateIdDirective,
    CalloutComponent, CommonModule, FormsModule, DropdownComponent, DropdownItemDirective, DropdownMenuDirective,
    DropdownToggleDirective, ReactiveFormsModule
  ],
  templateUrl: './project-preference.component.html',
  styleUrl: './project-preference.component.scss'
})
export class ProjectPreferenceComponent {
  emailIDForm!: FormGroup;
  isEditMode = false;

  projectName = 'CoreCredit';
  projectId = '5749-fediirowi-3827-dddkdko';
  description = `Deploying the latest version of the web application to the production environment. This release includes performance optimizations, bug fixes, and updated UI components.`;

  isEditModeUsage = false;

  constructor(private fb: FormBuilder) {

  }

  ngOnInit() {
    this.emailIDForm = this.fb.group({
      rules: this.fb.array([]),
    });
    this.addEmail();
  }

  usageValues: { [key: string]: string } = {
    memoryUsage: '0.00',
    cpuUsageCurrent: '0.00',
    networkEgressCurrent: '0.00',
    volumeUsageCurrent: '0.00',
    cpuUsageEstimated: '0.00',
    volumeUsageEstimated: '0.00',
    networkEgressEstimated: '0.00',
    storageUsageEstimated: '0.00',
  };

  userList = [
    { name: 'Preetham Jain', email: 'pjain@domain.com' },
    { name: 'Ed. Peeter', email: 'peeter.ed@domain.com' },
    { name: 'Jonathan Ford', email: 'ford.j@domain.com' }
  ];
  
  // Define labels and keys for fields
  currentUsageFields = [
    { label: 'Memory usage', key: 'memoryUsage' },
    { label: 'CPU usage', key: 'cpuUsageCurrent' },
    { label: 'Network usage (Egress)', key: 'networkEgressCurrent' },
    { label: 'Volume usage', key: 'volumeUsageCurrent' },
  ];

  estimatedUsageFields = [
    { label: 'CPU usage', key: 'cpuUsageEstimated' },
    { label: 'Volume usage', key: 'volumeUsageEstimated' },
    { label: 'Network usage (Egress)', key: 'networkEgressEstimated' },
    { label: 'Storage usage', key: 'storageUsageEstimated' },
  ];

  integrations = [
    {
      name: 'GitHub',
      logo: 'https://cdn-icons-png.flaticon.com/512/25/25231.png',
      status: 'connected',
      selected: false
    },
    {
      name: 'GitLAB',
      logo: 'https://cdn-icons-png.flaticon.com/512/5968/5968853.png',
      status: 'connected',
      selected: false
    }
  ];
  
  environments = [
    { name: 'Pre-prod - Environment', status: 'active', resourceLimit: 'CPU', members: 14 },
    { name: 'Prod - Environment', status: 'active', resourceLimit: 'CPU', members: 4 },
    { name: 'Prod - Environment', status: 'inactive', resourceLimit: 'CPU', members: 4 },
  ];

  preferenceData = {
    usage: false,
    billing: false,
    deployments: false,
    errors: false
  };

  saveUsageChanges() {
    this.isEditModeUsage = false;
    console.log('Saved usage values:', this.usageValues);
  }

  saveChanges() {
    this.isEditMode = false;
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