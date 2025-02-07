import { Component, OnInit } from '@angular/core';
import {Router} from '@angular/router';
import { CardBodyComponent,CardComponent,CardGroupComponent,NavComponent, NavItemComponent, NavLinkDirective, TabContentRefDirective, TabContentComponent, RoundedDirective, TabPaneComponent,
  FormControlDirective,  FormCheckInputDirective,
  FormCheckLabelDirective, FormDirective, FormCheckComponent
 } from '@coreui/angular';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import {ResourceQuotaComponent} from './resource-quota/resource-quota.component';
import {ServiceQuotaComponent} from './service-quota/service-quota.component';
import {ObservabilityLoggingComponent} from './observability-logging/observability-logging.component';
import { LoaderComponent } from '../loader/loader.component';
import { CommonModule } from '@angular/common';
import { SharedService } from '../services/shared.service';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ConfirmationModalComponent } from 'src/app/shared/modal/confirmation-modal/confirmation-modal.component';
import { ProjectsService } from '../projects/projects.service';
import { ToastrService } from 'ngx-toastr';
@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CardGroupComponent, CardComponent, CardBodyComponent, NavComponent, NavItemComponent, NavLinkDirective,
    TabContentRefDirective, TabContentComponent, TabPaneComponent,FormControlDirective,
    FormCheckInputDirective,FormCheckLabelDirective, FormDirective, FormCheckComponent,ReactiveFormsModule,
    ResourceQuotaComponent,ServiceQuotaComponent,ObservabilityLoggingComponent,LoaderComponent,CommonModule, ConfirmationModalComponent ],
  providers :[ProjectsService],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss'
})
export class SettingsComponent implements OnInit {

  activeTab : string = 'general';
  nameValidation : string  = "Name must contain alphabets & may contain hyphen. No special characters/numbers allowed.";
  generalProjectForm !: FormGroup;

 services : any = [
    { "id": 1, "name": "Web Hosting" },
    // { "id": 2, "name": "Domain Registration" }
  ]
  projectId: string = '';

  constructor(private fb:FormBuilder, private shared: SharedService, private modalService: NgbModal, private projectService:ProjectsService,
    private toastr:ToastrService
  ){
    const storedValue = this.shared.getCookie('project');
    if (storedValue) {
      this.projectId = JSON.parse(storedValue).id;
    }
  }

  ngOnInit(): void {
    this.generalProjectForm = this.fb.group({
      projectName : ['',this.shared.isValidName()],
      description :['']
    });
    this.getProjectDetails();
    //this.getDeploymentsByProject();
  }

  getProjectDetails(){
    this.projectService.getProjectDetailsById(this.projectId).subscribe((res: any) => {

  });
  }

  //TODO
  // getDeploymentsByProject(){

  // }

  updateProject():void{
    if(this.generalProjectForm.value.projectName == "")
      this.generalProjectForm.value.projectName = 'default';
    //Validate duplicate project name
    console.log(this.generalProjectForm.value);
    const req = {  
      name:this.generalProjectForm.value.projectName,    
      description:this.generalProjectForm.value.description
  }
    this.projectService.updateProject(this.projectId,req).subscribe((res: any) => {
        if(res.status == 'success')
        {
          this.toastr.success(res.message);
        }
    });
  }

  deleteProject(): void{
    const modalRef = this.modalService.open(ConfirmationModalComponent);
        modalRef.componentInstance.message = 'Are you sure you want to proceed?';
    
        modalRef.result.then(
          (result) => {
            if (result) {
              this.projectService.deleteProject(this.projectId).subscribe((res: any) => {
                if(res.status == 'success')
                {
                  this.toastr.success("Project deleted successfully");
                }
            });
              console.log('Confirmed delete!');
              
            } else {
              console.log('Cancelled delete!');
            }
          });
  }

}
