import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup,ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import {ProjectsService} from './projects.service';
import { SharedService } from '../../shared/services/shared.service';
import { ResourceQuotaComponent } from '../settings/resource-quota/resource-quota.component';
import {
 CardGroupComponent, CardComponent, CardBodyComponent, AccordionButtonDirective,
 AccordionComponent,
 AccordionItemComponent,
 TemplateIdDirective,
 TooltipDirective 
} from '@coreui/angular';
import { REGION_OPTIONS } from '../../shared/constants/nimbuz.constant';

@Component({
    selector: 'app-projects',
    standalone:true,
    imports: [ReactiveFormsModule, CommonModule, ResourceQuotaComponent,CardGroupComponent, CardComponent, CardBodyComponent,
      AccordionButtonDirective, AccordionComponent,AccordionItemComponent, TemplateIdDirective, TooltipDirective 
    ],
    providers: [ProjectsService],
    templateUrl: './projects.component.html',
    styleUrl: './projects.component.scss'
})
export class ProjectsComponent implements OnInit{
   
    projectForm !: FormGroup;
    isConfigure:boolean = false;
    nameValidation:string = "Name must be alphanumeric & may contain hyphen. No special characters allowed.";
    tableTheme = 'ag-theme-alpine';
    showButtonInChild = false;
    regionOptions : any = REGION_OPTIONS;
   
     constructor(
        private fb: FormBuilder, 
        private route:Router, 
        private toastr : ToastrService,
        private shared: SharedService,
        private project:ProjectsService)
        {
          this.tableTheme = this.shared.getCookie('theme');
        }

     ngOnInit(): void {
        this.projectForm = this.fb.group({
          projectName: ['',this.shared.isValidName()],
          projectDesc: [''],
          environmentName: ['',this.shared.isValidName()],
          region: [this.regionOptions[0].name],
        })
      }

  createProject(){
    if(this.projectForm.value.region == "ap-south-1 (Mumbai) - Default"){
      this.projectForm.value.region = 'ap-south-1';
    }
    if(this.projectForm.value.projectName == ""){
      this.projectForm.value.projectName = 'default';
    }
    if(this.projectForm.value.environmentName == ""){
      this.projectForm.value.environmentName = 'default';
    }
    const req={
      name:this.projectForm.value.projectName,
      description:this.projectForm.value.projectDesc,
      envName:this.projectForm.value.environmentName,
      region:this.projectForm.value.region
    }
    this.project.createProject(req).subscribe((res: any) => {
      if (res.status == 'success') {
        this.toastr.success(res.message);
        this.project.getAllProjects().subscribe((projectRes: any) => {
          this.shared.emitProjectDDChange(projectRes.data);
        });
      }
      this.route.navigate(['/deployment']);
    },
    error => {
      this.toastr.error(error);
    });
  
  }

  goBack(){
    this.route.navigate(['/deployment'],{ queryParams: { fromProject: true} });
  }

}
