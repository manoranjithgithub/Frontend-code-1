import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, RouterModule } from '@angular/router';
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
import { Preferencedata } from '../../../core/constants/preference-data.constant';
import { ProjectsService } from '../projects.service';
import { AuthService } from '../../../core/services/auth.service';
import { SidebarService } from '../../../shared/services/sidebar.service';

@Component({
  selector: 'app-project-preference',
  standalone: true,
  imports: [RouterModule, AccordionButtonDirective, AccordionComponent, AccordionItemComponent, TemplateIdDirective,
    CalloutComponent, CommonModule, FormsModule, DropdownComponent, DropdownItemDirective, DropdownMenuDirective,
    DropdownToggleDirective, ReactiveFormsModule, 
  ],
  providers: [ProjectsService],
  templateUrl: './project-preference.component.html',
  styleUrl: './project-preference.component.scss'
})

export class ProjectPreferenceComponent implements OnInit {

  projectDetails: any = '';
  projectNamenew: any = '';
  projectIdnew: any = '';
  projectDescriptionnew: any = '';
  projectEnvNames: any = '';

  generalSettingForm!: FormGroup;
  emailIDForm!: FormGroup;
  usageForm!: FormGroup;
  preferencesForm!: FormGroup;
  userForm!: FormGroup;

  isGeneralEditMode = false;
  isUsageEditMode = false;

  currentUsageFields = currentUsageFields;
  estimatedUsageFields = estimatedUsageFields;
  userList = userList;
  integrations = Integrations;
  environments = [{ name: '', resourceLimit: '', members: 1 }];
  preferenceData = Preferencedata;

  currentUsageData = [
  { resourceType: 'atto.m', quantity: 10, hours: '25.00 hrs', cost: 400 },
  { resourceType: 'atto.r', quantity: 24, hours: '12.00 hrs', cost: 240 },
  { resourceType: 'atto.m', quantity: 3, hours: '46 hrs', cost: 600 }
];

estimatedUsageData = [
  { resourceType: 'atto.m', quantity: 10, hours: '25.00 hrs', cost: 400 },
  { resourceType: 'atto.r', quantity: 24, hours: '12.00 hrs', cost: 240 },
  { resourceType: 'atto.m', quantity: 3, hours: '46 hrs', cost: 600 }
];

get currentUsageTotal() {
  return this.currentUsageData.reduce((sum, item) => sum + item.cost, 0);
}

get estimatedUsageTotal() {
  return this.estimatedUsageData.reduce((sum, item) => sum + item.cost, 0);
}

  constructor(private fb: FormBuilder , private projectService: ProjectsService , private route: ActivatedRoute
    , private authService: AuthService, private sideNavService: SidebarService ) {}

  ngOnInit() {
    this.route.queryParams.subscribe(params => {
      this.projectIdnew = params['projectId'];
    });

    this.projectService.getProjectDetailsById(this.projectIdnew).subscribe((res: any) => {
      if(res.status === "Success"){
        this.projectDetails = res.data;
        this.projectEnvNames = (this.projectDetails.environments || []).map((env: any) => env.name);
        this.updateEnvironments();
      }

      this.generalSettingForm = this.fb.group({
        projectName: [this.projectDetails.name],
        projectId: [this.projectDetails.id],
        description: [this.projectDetails.descriptions],
      });
    });

    this.emailIDForm = this.fb.group({
      rules: this.fb.array([]),
    });
    this.addEmail();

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

  updateEnvironments() {
    const envCount = this.projectEnvNames.length;
    this.environments = this.projectEnvNames.map((name:any) => ({
      name,
      resourceLimit: 'CPU',   
      members: 1,  
    }));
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