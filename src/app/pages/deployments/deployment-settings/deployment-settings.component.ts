import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  AccordionButtonDirective,
  AccordionComponent,
  AccordionItemComponent,
  TemplateIdDirective,
  CalloutComponent
} from '@coreui/angular';
import { ResourceQuotaComponent } from '../../settings/resource-quota/resource-quota.component';
import { CommonModule } from '@angular/common';
@Component({
  selector: 'app-deployment-settings',
  standalone: true,
  imports: [AccordionComponent,
    AccordionItemComponent,
    TemplateIdDirective,
    AccordionButtonDirective,ReactiveFormsModule,ResourceQuotaComponent,CommonModule, CalloutComponent],
  templateUrl: './deployment-settings.component.html',
  styleUrl: './deployment-settings.component.scss'
})
export class DeploymentSettingsComponent implements OnInit {

  generalSettingsForm !: FormGroup;
  sourceSettingsForm!: FormGroup;
  networkSettingsForm !: FormGroup;
  buildSettingsForm !: FormGroup;
  deploySettingsForm !: FormGroup;

  isGenerateDomain : boolean = false;
  isCustomDomain : boolean = false;

  zipUpload : boolean = false;
  vcsDeploy : boolean = true;
  allowedFileTypes: string[] = ['.zip', '.rar'];

  type = [
    { "id": 1, "name": "vcs" },
    { "id": 2, "name": "zip" },
  ]

  constructor(private fb:FormBuilder){
  }

  ngOnInit(): void {
    this.generalSettingsForm = this.fb.group({
      deploymentId : ['093bb1a7-4cdd-4f3a-a582-efa296793c7d'],
      name : ['Deployment1'],
      instanceType :['atto.r'],
      environmentId : ['tryOne'],
      region :[{value: 'ap-south-1', disabled: true}],
      replicas : ['2'],
      ephemeralStorage : ['5GB'],
      storage : ['2GB']
    })
    
    this.sourceSettingsForm = this.fb.group({
      type : [{value: 'vcs', disabled: true}],
      provider : [{value: 'GitHub', disabled: true}],
      repoUrl : ['https://github.com/username/repository.git'],
      branchName : ['Dev'],
      fileInput : ['', [Validators.required,this.fileValidator.bind(this)]],
      fileName : ['spoon-main.tar']
    });

     this.networkSettingsForm = this.fb.group({
      serviceDomainPort : [''],
      customDomainPort : [''],
      privateNetworkUrl : ['']
    });

    this.buildSettingsForm = this.fb.group({
      buildCommand : ['']
    });

    this.deploySettingsForm = this.fb.group({
      startCommand : ['']
    });
  }

  fileValidator(control: any): { [key: string]: boolean } | null {
    const file = control.value;
    if (file) {
      const fileExtension = file.split('.').pop()?.toLowerCase();
      if (!this.allowedFileTypes.includes(`.${fileExtension}`)) {
        return { invalidFileType: true };
      }
    }
    return null; 
  }

  onFileSelect(event: any): void {
    const file = event.target.files[0];
    if (file) {
      const fileNameWithoutExtension = this.removeFileExtension(file.name);
      this.sourceSettingsForm.get('fileName')?.patchValue(fileNameWithoutExtension)
    }
  }

  removeFileExtension(fileName: string): string {
    const fileNameParts = fileName.split('.');
    if (fileNameParts.length > 1) {
      fileNameParts.pop(); 
    }    
    return fileNameParts.join('.'); 
  }

  onTypeChange() : void {
    const selectedValue = this.sourceSettingsForm.get('type')?.value;
    console.log('Dropdown value changed:', selectedValue);
    if(selectedValue === "vcs"){
        this.zipUpload = false;
        this.vcsDeploy = true;
        this.sourceSettingsForm.get('provider')?.patchValue('GitLab');
    }
    else if(selectedValue === "zip"){
      this.zipUpload = true;
      this.vcsDeploy = false;
      this.sourceSettingsForm.get('provider')?.patchValue('');
    }
  }

  onGeneralSubmit() : void {
    console.log (this.generalSettingsForm.value);
  }

  onSourceSubmit() : void {
    console.log (this.sourceSettingsForm.value);
  }

  onNetworkingSubmit () : void {

  }

  onBuildSubmit() : void{

  }

  onDeploySubmit() : void{

  }
}
