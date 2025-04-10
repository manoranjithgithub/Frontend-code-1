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
import { SharedService } from 'src/app/shared/services/shared.service';
import { DeploymentsService } from '../deployment.service';
import { ToastrService } from 'ngx-toastr';
@Component({
  selector: 'app-deployment-settings',
  standalone: true,
  imports: [AccordionComponent,
    AccordionItemComponent,
    TemplateIdDirective,
    AccordionButtonDirective,ReactiveFormsModule,ResourceQuotaComponent,CommonModule, CalloutComponent],
  templateUrl: './deployment-settings.component.html',
  styleUrl: './deployment-settings.component.scss',
  providers:[DeploymentsService]
})
export class DeploymentSettingsComponent implements OnInit {

  generalSettingsForm !: FormGroup;
  sourceSettingsForm!: FormGroup;
  networkSettingsForm !: FormGroup;
  buildSettingsForm !: FormGroup;
  deploySettingsForm !: FormGroup;
  deploymentdetails: any;
  isGenerateDomain : boolean = false;
  isCustomDomain : boolean = false;

  zipUpload : boolean = false;
  vcsDeploy : boolean = false;
  allowedFileTypes: string[] = ['.zip', '.rar'];
  fileError: string = '';
  selectedFile: File | null = null;

  type = [
    { "id": 1, "name": "gitLab" },
    { "id": 2, "name": "gitHub" },
    { "id": 3, "name": "zip" },
  ]

  constructor(private fb:FormBuilder, private sharedService: SharedService, private deploymentService: DeploymentsService,
    private toaster: ToastrService,
  ){
  }

  ngOnInit(): void {
    this.generalSettingsForm = this.fb.group({
      name : [''],
      instanceType :[''],
      region :[{value: '', disabled: true}],
      replicas : [''],
      ephemeralStorage : [''],
      storage : ['']
    })
    
    this.sourceSettingsForm = this.fb.group({
      type : [{value: '', disabled: true}],
      provider : [{value: '', disabled: true}],
      repoUrl : [''],
      branchName : [''],
      fileInput : ['', [Validators.required,this.fileValidator.bind(this)]],
      fileName : ['']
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

    this.sharedService.deploymentData$.subscribe(data => {
      this.deploymentdetails = data;
      if(this.deploymentdetails){
        this.getDeploymentById();
      }
    });
  }

  getDeploymentById():void{
    this.deploymentService.getDeploymentById(this.deploymentdetails?.id).subscribe((res: any) => {
        if(res.status === "Success"){
          //General settings
          this.generalSettingsForm.get('name')?.setValue(res.data.name);
          this.generalSettingsForm.get('instanceType')?.setValue(res.data.instance_type);
          this.generalSettingsForm.get('region')?.setValue('ap-south-1');
          this.generalSettingsForm.get('replicas')?.setValue(res.data.replicas);
          this.generalSettingsForm.get('ephemeralStorage')?.setValue(res.data.ephemeral_storage);
          this.generalSettingsForm.get('storage')?.setValue(res.data.storage);

          //Source
          this.sourceSettingsForm.get('type')?.setValue(res.data.type);
          if(this.sourceSettingsForm.get('type')?.value === "gitLab" || this.sourceSettingsForm.get('type')?.value === "gitHub"){
                   this.zipUpload = false;
                   this.vcsDeploy = true;
              }
              else if(this.sourceSettingsForm.get('type')?.value === "zip"){
                this.zipUpload = true;
                this.vcsDeploy = false;
              }
          this.sourceSettingsForm.get('provider')?.setValue(res.data.provider);
          this.sourceSettingsForm.get('repoUrl')?.setValue(res.data.repo_url);
          this.sourceSettingsForm.get('branchName')?.setValue(res.data.branch_name);
          this.sourceSettingsForm.get('fileName')?.setValue(res.data.zip_file_name);

          //Build
          this.buildSettingsForm.get('build_command')?.setValue(res.data.build_command);

          //Deploy
          this.deploySettingsForm.get('start_command')?.setValue(res.data.start_command);
        }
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
      this.selectedFile = file;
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

  onZipUpload(): void {
    if (this.sourceSettingsForm.invalid) {
      this.fileError = 'Please select a valid file to upload.';
    }
    else {
    const environment = this.sharedService.getCookie('environment');
    const envId = environment ? JSON.parse(environment).id : null;
    if (this.selectedFile && envId) {
    const formData = new FormData();
      
      if (this.selectedFile) {
      formData.append('file', this.selectedFile, this.selectedFile.name);
      }
      formData.append('type', 'ZIP');
    
      this.deploymentService.uploadZipDeployment(envId,formData).subscribe((res: any) => {
        if (res.status === 'Success') {
        this.fileError = '';
        this.sourceSettingsForm.get('fileName')?.patchValue(this.selectedFile?.name);
        this.toaster.success('File uploaded successfully');
        }
    },
    err => {
      this.toaster.success('Error uploading file');
      console.error(err);
    })
  }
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
