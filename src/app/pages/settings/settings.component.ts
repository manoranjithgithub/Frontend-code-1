import { Component, OnInit, ViewChild } from '@angular/core';
import {Router, RouterLink} from '@angular/router';
import { CardBodyComponent,CardComponent,CardGroupComponent,NavComponent, NavItemComponent, NavLinkDirective, TabContentRefDirective, TabContentComponent, RoundedDirective, TabPaneComponent,
  FormControlDirective,  FormCheckInputDirective,
  FormCheckLabelDirective, FormDirective, FormCheckComponent
 } from '@coreui/angular';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import {ResourceQuotaComponent} from './resource-quota/resource-quota.component';
import {ServiceQuotaComponent} from './service-quota/service-quota.component';
import {ObservabilityLoggingComponent} from './observability-logging/observability-logging.component';
import { LoaderComponent } from '../../shared/components/loader/loader.component';
import { CommonModule } from '@angular/common';
import { SharedService } from '../../shared/services/shared.service';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ConfirmationModalComponent } from '../../shared/components/modal/confirmation-modal/confirmation-modal.component';
import { ProjectsService } from '../projects/projects.service';
import { ToastrService } from 'ngx-toastr';
import { DeploymentsService } from '../../shared/services/deployments.service';
import { ModalComponent } from '../../shared/components/model/model.component';
import { FormsModule } from '@angular/forms';
@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CardGroupComponent, CardComponent, CardBodyComponent, NavComponent, NavItemComponent, NavLinkDirective,
    TabContentRefDirective, TabContentComponent, TabPaneComponent,FormControlDirective,ModalComponent,
    FormCheckInputDirective,FormCheckLabelDirective, FormDirective, FormCheckComponent,ReactiveFormsModule,RouterLink,
    ResourceQuotaComponent,ServiceQuotaComponent,ObservabilityLoggingComponent,LoaderComponent,CommonModule, ConfirmationModalComponent,FormsModule ],
  providers :[ProjectsService, DeploymentsService],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss'
})
export class SettingsComponent implements OnInit {

  activeTab : string = 'general';
  nameValidation : string  = "Name must be alphanumeric & may contain hyphen. No special characters allowed.";
  generalProjectForm !: FormGroup;
  environmentForm !: FormGroup;
  environments:any ;

 services : any = [
    { "id": 1, "name": "Web Hosting" },
    { "id": 2, "name": "Domain Registration" }
  ]


  projectId: string = '';

  @ViewChild('editEnvironmentsModel') private editEnvironmentsModel!: ModalComponent;
  
    public editEnvironmentsModelConfig: any = {
      modalTitle: 'Edit environment',
      width: '500px',
      height: '1500px',
      hideDismissButton: () => true,
      hideCloseButton: () => true
    };

  constructor(private fb:FormBuilder, private shared: SharedService, private modalService: NgbModal, private projectService:ProjectsService,
    private toastr:ToastrService, private http: DeploymentsService, private router:Router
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

    this.environmentForm = this.fb.group({
      envName : ['',this.shared.isValidName()]
    });
    
    this.getProjectDetails();
    this.getEnvironments();
    //this.getDeploymentsByProject();
  }

  getProjectDetails(){
    this.projectService.getProjectDetailsById(this.projectId).subscribe((res: any) => {

  });
  }

  getEnvironments():void{
    this.http.getEnvironment().subscribe((res: any) => {
      this.environments = res.data;
    })
  }

  //TODO
  // getDeploymentsByProject(){

  // }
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
      case 'edit':
        this.editEnvironment(env)
        break;
      case 'delete':
        this.deleteEnvironment(env)
        break;
    }
  }

  editEnvironment(env: any) : void{
    this.environmentForm.patchValue({
      envName: env.name
    });
    this.editEnvironmentsModel.open();
  }

  updateEnvironment() : void{
    //Call update env api, Validate for duplicate name
    this.editEnvironmentsModel.close();
    this.toastr.success("Updated successfully");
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
          this.projectService.deleteEnvironment(this.projectId,env.id).subscribe((res: any) => {
            if(res.status === 'success'){
              this.toastr.success(res.message);
              this.getEnvironments();
              console.log('Deleted environment');
            }
        });
        } else {
          console.log('Cancelled delete environment!');
        }
      });
  }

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
                  this.toastr.success(res.message);
                  this.router.navigate(['/deployment']);
                  console.log('Confirmed delete project!');
                }
            });
            } else {
              console.log('Cancelled delete project!');
            }
          });
  }

}
