import { Component, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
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
import { SharedService } from 'src/app/shared/services/shared.service';
import { ModalComponent } from 'src/app/shared/components/model/model.component';
import { ToastrService } from 'ngx-toastr';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ConfirmationModalComponent } from '../../../shared/components/modal/confirmation-modal/confirmation-modal.component';

@Component({
  selector: 'app-project-preference',
  standalone: true,
  imports: [RouterModule, AccordionButtonDirective, AccordionComponent, AccordionItemComponent, TemplateIdDirective,
    CalloutComponent, CommonModule, FormsModule, DropdownComponent, DropdownItemDirective, DropdownMenuDirective,
    DropdownToggleDirective, ReactiveFormsModule, ConfirmationModalComponent,ModalComponent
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

  envId: any = '';
  nameValidation : string  = "Name must be alphanumeric & may contain hyphen. No special characters allowed.";

  generalSettingForm!: FormGroup;
  emailIDForm!: FormGroup;
  usageForm!: FormGroup;
  preferencesForm!: FormGroup;
  userForm!: FormGroup;
  environmentForm !: FormGroup;

  isGeneralEditMode = false;
  showAddUserForm = false;
  activeEnv: any = null;

  currentUsageFields = currentUsageFields;
  estimatedUsageFields = estimatedUsageFields;
  userList = userList;
  integrations = Integrations;
  environments = [{ id:'',name: '', resourceLimit: '', members: 1 }];
  preferenceData = Preferencedata;
  newUser = { name: '', email: '' };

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

 @ViewChild('editEnvironmentsModel') private editEnvironmentsModel!: ModalComponent;
  
    public editEnvironmentsModelConfig: any = {
      modalTitle: 'Edit environment',
      width: '500px',
      height: '1500px',
      hideDismissButton: () => true,
      hideCloseButton: () => true
    };

  constructor(private fb: FormBuilder , private projectService: ProjectsService , private route: ActivatedRoute
    , private authService: AuthService, private sideNavService: SidebarService, private shared:SharedService, 
    private toastr:ToastrService, private modalService: NgbModal,  private router:Router ) {}

  ngOnInit() {
    this.route.queryParams.subscribe(params => {
      this.projectIdnew = params['projectId'];
    });

    this.projectService.getProjectDetailsById(this.projectIdnew).subscribe((res: any) => {
      if(res.status === "Success"){
        this.projectDetails = res.data;
        console.log("Project Details",this.projectDetails);
       // this.projectEnvNames = (this.projectDetails.environments || []).map((env: any) => env.name);
       this.projectEnvNames = (this.projectDetails.environments || []).map((env: any) => ({
        name: env.name,
        id: env.id
      }));
       this.updateEnvironments();
      }

      this.generalSettingForm = this.fb.group({
        projectName: [this.projectDetails.name],
        projectId: [this.projectDetails.id],
        description: [this.projectDetails.description],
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

    this.userForm = this.fb.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    role: ['', Validators.required]
    });

    this.environmentForm = this.fb.group({
      envName : ['',this.shared.isValidName()]
    });
  }

  updateEnvironments() {
    const envCount = this.projectEnvNames.length;
    this.environments = this.projectEnvNames.map((env:any) => ({
      id: env.id,
      name: env.name,
      resourceLimit: 'CPU',   
      members: 1,  
    }));
  }

  onOptionSelected(event: Event, env: any): void {
    const moreOptions = event.target as HTMLSelectElement;
    const selectedValue = moreOptions.value;
    this.onActionSelected(selectedValue, env);
    if (selectedValue !== "three-dots") {
      moreOptions.options[0].text = '⋮';
      moreOptions.value = "three-dots";
    }
  }

  onActionSelected(action: any, env: any): void {
    switch (action) {
      case 'view':
        this.viewEnvironment(env)
        break;
      case 'edit':
        this.editEnvironment(env)
        break;
      case 'delete':
        this.deleteEnvironment(env)
        break;
    }
  }

  viewEnvironment(env: any) : void{
    this.router.navigate(['/environment-preferences'], {
      queryParams: {
        envName: env.name,
        region: env.region,
        envId: env.id, 
        projectId: this.projectIdnew 
      }
    });
  }

  editEnvironment(env: any) : void{
      this.envId = env.id;
      this.environmentForm.patchValue({
        envName: env.name
      });
      this.editEnvironmentsModel.open();
    }
  
    updateEnvironment() : void{
      const req = {
        name: this.environmentForm.get('envName')?.value,
      }
      this.projectService.updateEnvironment(this.projectIdnew,this.envId, req).subscribe((res: any) => {
        if(res.status === 'Success'){
          this.toastr.success("Updated successfully");
           this.projectService.getEnvironmentsByProject(this.projectIdnew).subscribe((envRes: any) => {
             this.shared.emitEnvDDChange(envRes.data);
             this.environments = this.mapEnvironments(envRes.data);
           });
        }
      },
      err => {
        console.error("Updated failed");
      });
     this.editEnvironmentsModel.close();
    }

  toggleDropdown(env: any) {
     this.activeEnv = this.activeEnv === env ? null : env;
  }
  
    closeModal() : void{
      this.editEnvironmentsModel.close();
    }
  
    deleteEnvironment(env: any) : void{
      console.log("delete environment action");
      const modalRef = this.modalService.open(ConfirmationModalComponent);
      modalRef.componentInstance.message = 'Are you sure you want to proceed?';
  
      modalRef.result.then(
        (result) => {
          if (result) {
            this.projectService.deleteEnvironment(this.projectIdnew,env.id).subscribe((res: any) => {
              if(res.status === 'Success'){
                this.toastr.success(res.message);
                this.projectService.getEnvironmentsByProject(this.projectIdnew).subscribe((envRes: any) => {
                this.shared.emitEnvDDChange(envRes.data);
                this.environments = this.mapEnvironments(envRes.data);
                 });
                // this.router.navigate(['/project']);
                console.log('Deleted environment');
              }
          });
          } else {
            console.log('Cancelled delete environment!');
          }
        });
    }

    private mapEnvironments(envData: any[]): any[] {
      return envData.map((env: any) => ({
        id: env.id,
        name: env.name,
        resourceLimit: 'CPU',
        members: 1,
      }));
    }
  

  saveGeneralChanges() {
  const { projectName, description } = this.generalSettingForm.value;

    const reqBody = {
      "name": projectName,
      "description": description ?? ""
    };

  this.projectService.updateProject(this.projectIdnew, reqBody).subscribe((res: any) => {
    if (res.status === 'Success') {
      this.toastr.success('Updated Successfully');
      this.router.navigate(['/project']);
    } else {
      this.toastr.error(res.message);
    }
  });
  this.isGeneralEditMode = false;
  }

  toggleGeneralEditMode() {
    this.isGeneralEditMode = !this.isGeneralEditMode;
  }

  toggleAddUserForm() {
    this.showAddUserForm = !this.showAddUserForm;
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
  
  addUser() {
    if (this.userForm.valid) {
      this.userList.push({ ...this.userForm.value });
      this.userForm.reset();
      this.showAddUserForm = false;
    } else {
      this.userForm.markAllAsTouched();
    }
  }

  cancelAddUser() {
  this.userForm.reset();
  this.showAddUserForm = false;
  }

  addEmail(): void {
    this.rulesFormArray.push(this.createRule());
  }

  removeEmail(index: number): void {
    this.rulesFormArray.removeAt(index);
  }
}