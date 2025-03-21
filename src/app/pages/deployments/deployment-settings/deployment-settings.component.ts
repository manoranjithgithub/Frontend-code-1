import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import {
  AccordionButtonDirective,
  AccordionComponent,
  AccordionItemComponent,
  TemplateIdDirective
} from '@coreui/angular';
import { ResourceQuotaComponent } from '../../settings/resource-quota/resource-quota.component';
import { CommonModule } from '@angular/common';
import { CalloutComponent } from '@coreui/angular';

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
  isFocused: boolean = false; 

  isGenerateDomain : boolean = false;
  isCustomDomain : boolean = false;

  zipUpload : boolean = false;
  vcsDeploy : boolean = true;

  constructor(private fb:FormBuilder){
  }

  ngOnInit(): void {
    this.generalSettingsForm = this.fb.group({
      deploymentId : ['093bb1a7-4cdd-4f3a-a582-efa296793c7d'],
      name : ['Deployment1'],
      instanceType :['atto.r'],
      environmentId : ['tryOne'],
      region :['ap-south-1'],
      replicas : ['2'],
      ephemeralStorage : ['5GB'],
      storage : ['2GB']
    })
    
    this.sourceSettingsForm = this.fb.group({
      type : ['vcs'],
      provider : ['GitHub'],
      repoUrl : ['https://github.com/username/repository.git'],
      branchName : ['Dev'],
      file : [''],
      fileName : ['spoon-main.tar']
    });

    
  }

  onFocus(): void {
    this.isFocused = true;
  }

  // Hide icons when input loses focus
  onBlur(): void {
    this.isFocused = false;
  }

  onSave(): void {
    
  }

  // Cancel action (clears the input)
  onCancel(): void {
   
  }

  onFileSelect(event: any): void {
    const file = event.target.files[0];
    if (file) {
      const fileNameWithoutExtension = this.removeFileExtension(file.name);
     // this.configForm.get('name')?.patchValue(fileNameWithoutExtension)
    }
  }

  removeFileExtension(fileName: string): string {
    const fileNameParts = fileName.split('.');
    if (fileNameParts.length > 1) {
      fileNameParts.pop(); 
    }    
    return fileNameParts.join('.'); 
  }
}
