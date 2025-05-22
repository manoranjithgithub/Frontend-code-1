import { Component, OnInit } from '@angular/core';
import {
  CardBodyComponent, CardComponent, CardGroupComponent, AccordionButtonDirective,
  AccordionComponent, AccordionItemComponent, TemplateIdDirective,
  FormModule
} from '@coreui/angular';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { DeploymentsService } from '../deployment.service';
import { SharedService } from '../../../shared/services/shared.service';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-deployment-config-maps',
  standalone: true,
  imports: [CardBodyComponent, CardComponent, CardGroupComponent, AccordionButtonDirective,
    AccordionComponent, AccordionItemComponent, TemplateIdDirective, CommonModule, FormModule, ReactiveFormsModule],
  providers: [DeploymentsService],
  templateUrl: './deployment-config-maps.component.html',
  styleUrl: './deployment-config-maps.component.scss'
})
export class DeploymentConfigMapsComponent implements OnInit {
  isFilePath: boolean = false;
  fileUploadForm!: FormGroup;
  deploymentdetails: any;
  selectedFile: any;


  constructor(private fb: FormBuilder, private sharedService: SharedService,
    private deploymentsService: DeploymentsService, private ac: ActivatedRoute
  ) { }

  ngOnInit(): void {
    this.fileUploadForm = this.fb.group({
      fileInput: [''],
      filePath: [''],
      fileName: ['']
    });
    // this.sharedService.deploymentData$.subscribe(data => {
    //   console.log('Data from super parent:', data);
    //   this.deploymentdetails = data;

    // });

    this.ac.queryParams.subscribe(params => {
      const depolyementId = params['id'];
      if (depolyementId) {
        this.deploymentsService.getDeploymentById(depolyementId).subscribe((res: any) => {
          this.deploymentdetails = res.data;
          this.fileUploadForm.get('filePath')?.setValue(this.deploymentdetails?.config_file_path)
          this.fileUploadForm.get('fileName')?.setValue(this.deploymentdetails?.config_file_name)
        })
      }
    });
  }

  onFileSelect(event: any): void {
    this.selectedFile = event.target.files[0];
  }

  updateConfigFile() {
    const filePathControl = this.fileUploadForm.get('filePath')?.value;
    const fileInputControl = this.fileUploadForm.get('fileInput')?.value;
    const fileName = fileInputControl.split("\\").pop();
    const formData = new FormData();
    if (filePathControl && fileName && this.selectedFile) {
      formData.append('file', this.selectedFile, this.selectedFile?.name);
      formData.append('filePath', filePathControl);
      formData.append('name', this.deploymentdetails?.name);
      formData.append('stageToExecute', 'deploy');
    }
    console.log(this.deploymentdetails)
    this.deploymentsService.uploadConfigFile(this.deploymentdetails?.environment_id, formData).subscribe(res => {
      console.log(res)
    })
  }
}
