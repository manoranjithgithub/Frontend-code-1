import { Component } from '@angular/core';
import { CardGroupComponent, CardComponent, CardBodyComponent,
  FormControlDirective,  FormCheckInputDirective,
  FormCheckLabelDirective, FormDirective, FormCheckComponent
} from '@coreui/angular';
import { ReactiveFormsModule, FormsModule, FormGroup, FormBuilder, Validators, FormArray, FormControl } from '@angular/forms';
import { SharedService } from 'src/app/services/shared.service';
import { ActivatedRoute, Router } from '@angular/router';
import { DeploymentsService } from 'src/app/services/deployments.service';
import { ToastrService } from 'ngx-toastr';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-create-deployments',
  standalone: true,
  imports: [CommonModule, CardGroupComponent, CardComponent, CardBodyComponent, FormCheckInputDirective,FormCheckLabelDirective, FormDirective, FormCheckComponent,ReactiveFormsModule,FormsModule],
  templateUrl: './create-deployments.component.html',
  styleUrl: './create-deployments.component.scss',
  providers: [DeploymentsService]
})
export class CreateDeploymentsComponent {
  editDeploymentForm!:FormGroup;
  envId:string = '';
  deploymentId:string = '';
  secretsList:any;
  configsList:any;
 
  constructor(private fb: FormBuilder, private sharedService: SharedService,private router:Router,
    private activatedRoute: ActivatedRoute, private http:DeploymentsService, private toaster:ToastrService){
    this.envId = JSON.parse(`${this.sharedService.getCookie('environment')}`).id;
    this.activatedRoute.queryParams.subscribe(params => {
      this.deploymentId = params['id'];
    });
    this.initializeForm();
  }
  
  initializeForm():void{
    this.editDeploymentForm = this.fb.group({
      replicaCount : ['', Validators.required],
      data: this.fb.array([this.createDataGroup()]),
        minRam:['', Validators.required],
        maxRam:['', Validators.required],
        minCpu:['', Validators.required],
        maxCpu:['', Validators.required],
        minStorage:['', Validators.required],
        maxStorage:['', Validators.required]
    })
  }

  get data(): FormArray {
    return this.editDeploymentForm.get('data') as FormArray;
  }

  createDataGroup(): FormGroup {
    return this.fb.group({
      key: [''],
      value: [''],
      isSecret: new FormControl(false),
      isConfig :new FormControl(false)
    });
  }

  goToDeployments():void{
    window.history.back();
  }

  onSubmit() {
    console.log(this.editDeploymentForm.value);
  }

  addNewItem(){
    this.data.push(this.createDataGroup());
  }

  removeData(index: number): void {
    const dataFormArray = this.data;
    if (dataFormArray.length > 1) {
      dataFormArray.removeAt(index);
    } else {
      this.toaster.warning('Cannot remove the last item.');
    }
  }

  onOptionSelected(event: Event, index : number) : void{
    const dataFormArray = this.data.at(index);
    const selectedValue = (event.target as HTMLSelectElement).value;
    if(selectedValue === "key")
      {
      dataFormArray.get('isSecret')?.setValue(false);    
      dataFormArray.get('isConfig')?.setValue(false);
      }
    if(selectedValue === "secret")
    {
      dataFormArray.get('isSecret')?.setValue(true);
      dataFormArray.get('isConfig')?.setValue(false);
      this.http.getSecretsList(this.envId).subscribe((res: any) => {
        if (res.success) {
          this.secretsList = res.data;
        }
      });
    }
    else if(selectedValue === "configMap")
    {
      dataFormArray.get('isSecret')?.setValue(false);
      dataFormArray.get('isConfig')?.setValue(true);
      this.http.getConfigList(this.envId).subscribe((res: any) => {
        if (res.success) {
          this.configsList = res.data;
        }
      });
    }
  }

  updateDeployment():void{
    const data = {
      replicas: this.editDeploymentForm.value.replicaCount,
    }
    this.http.updateDeployment(this.envId, this.deploymentId, data).subscribe((res: any) => {
      if (res.success) {
        this.toaster.success('Updated Successfully');
        this.router.navigate(['/deployment']);
      } else {
        this.toaster.error(res.message)
      }
    }, error => {
    });
  }
}
