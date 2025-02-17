import { Component } from '@angular/core';
import { CardGroupComponent, CardComponent, CardBodyComponent,
  FormControlDirective,  FormCheckInputDirective,
  FormCheckLabelDirective, FormDirective, FormCheckComponent
} from '@coreui/angular';
import { ReactiveFormsModule, FormsModule, FormGroup, FormBuilder, Validators, FormArray, FormControl } from '@angular/forms';
import { SharedService } from '../../../shared/services/shared.service';
import { ActivatedRoute, Router } from '@angular/router';
import { DeploymentsService } from '../../../shared/services/deployments.service';
import { ToastrService } from 'ngx-toastr';
import { CommonModule } from '@angular/common';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';

interface DataFormGroup {
  type: FormControl<string | null>;
  key: FormControl<string | null>;
  value: FormControl<any>;
  isSecret : FormControl<boolean>;
  isConfig : FormControl<boolean>;
}

type DataFormArray = FormArray<FormGroup<DataFormGroup>>;
@Component({
    selector: 'app-create-deployments',
    standalone:true,
    imports: [CommonModule, CardGroupComponent, CardComponent, CardBodyComponent, FormCheckInputDirective, FormCheckLabelDirective, FormDirective, FormCheckComponent, ReactiveFormsModule, FormsModule, LoaderComponent],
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
  deploymentData :any;

  dropdownOptions =  [
      { value: 'plain', label: 'Key' },
      { value: 'secret', label: 'Secret' },
      { value: 'configMap', label: 'ConfigMap' }
    ]


//    deploymentData : any = {
//      "success": true,
//      "data": {
//          "id": "61fe67e1-3aa9-40b7-bf35-724b1aa08b63",
//          "name": "test",
//          "namespace": "bb212db4-e766-43af-9d74-2a38ac12acdf",
//          "createdAt": "2024-07-28T10:31:16.000Z",
//          "replicas": 2,
//          "availableReplicas": 0,
//        "environmentVariables": [
//              {
//                  "type": "key",
//                  "key": "key1",
//                  "value": "value1"
//              }, {
//                  "type": "secret",
//                  "value": "mysql"
//              }, {
//                  "type": "configMap",
//                  "value": "testmysql"
//              }
//          ],
//          "resources": {
//              "cpu": {
//                  "requested": 1,
//                  "limits": 2,
//                  "used": 0.5
//              },
//              "memory": {
//                  "requested": "100Mi",
//                  "limits": "500Mi",
//                  "used": "200Mi"
//              },
//              "ephemeralStorage": {
//                  "requested": "1Gi",
//                  "limits": "5Gi",
//                  "used": "200Mi"
//              }
//          }
//      }
//  }
 
  constructor(private fb: FormBuilder, private sharedService: SharedService,private router:Router,
    private activatedRoute: ActivatedRoute, private http:DeploymentsService, private toaster:ToastrService){
    this.envId = JSON.parse(`${this.sharedService.getCookie('environment')}`).id;
    this.activatedRoute.queryParams.subscribe(params => {
      this.deploymentId = params['id'];
    });
    this.initializeForm();
    this.http.getSecretsList(this.envId).subscribe((res: any) => {
      if (res.success) {
        this.secretsList = res.data;
      }
    });
    this.http.getConfigList(this.envId).subscribe((res: any) => {
      if (res.success) {
        this.configsList = res.data;
      }
    });
    this.getDeploymentById();
    
  }


  populateForm() {
    const replicas = this.deploymentData.replicas;
    const data = this.deploymentData.environmentVariables;
    const resources = this.deploymentData.resources;

    const dataArray = this.editDeploymentForm.get('data') as DataFormArray;
    dataArray.clear();

    this.editDeploymentForm.patchValue({
      replicaCount: replicas
    });

    Object.keys(data).forEach(key => {
      const formGroup = this.fb.group({
        type: [data[key].type],
        key: [data[key].key],
        value: [data[key].value],
        isSecret : data[key].type === "secret" ? true : false,
        isConfig : data[key].type === "configMap" ? true : false
      }) as FormGroup<DataFormGroup>;

      dataArray.push(formGroup);
    })

    this.editDeploymentForm.get('resources.cpu.requested')?.patchValue(resources.cpu.requested);
    this.editDeploymentForm.get('resources.cpu.limits')?.patchValue(resources.cpu.limits);
    this.editDeploymentForm.get('resources.memory.requested')?.patchValue(resources.memory.requested);
    this.editDeploymentForm.get('resources.memory.limits')?.patchValue(resources.memory.limits)
    this.editDeploymentForm.get('resources.ephemeralStorage.requested')?.patchValue(resources.ephemeralStorage.requested);
    this.editDeploymentForm.get('resources.ephemeralStorage.limits')?.patchValue(resources.ephemeralStorage.limits);
  }
  
  initializeForm():void{
    this.editDeploymentForm = this.fb.group({
      replicaCount : ['', Validators.required],
      data: this.fb.array([this.createDataGroup()]),
      resources : this.fb.group({
       cpu : this.fb.group ({
        requested:['', Validators.required],
        limits:['', Validators.required],
       }) ,
       memory : this.fb.group ({
        requested:['', Validators.required],
        limits:['', Validators.required],
       }),
       ephemeralStorage : this.fb.group ({
        requested:['', Validators.required],
        limits:['', Validators.required]
       })
      })
    })
  }

  get data(): FormArray {
    return this.editDeploymentForm.get('data') as FormArray;
  }

  createDataGroup(): FormGroup {
    return this.fb.group({
      type : new FormControl(this.dropdownOptions[0].value),
      key: [''],
      value: [''],
      isSecret: new FormControl(false),
      isConfig :new FormControl(false),
    });
  }

  getDeploymentById():void{
    this.http.getDeploymentById(this.envId, this.deploymentId).subscribe((res: any) => {
      if (res.success) {
        console.log(res);
        this.deploymentData = res.data;
        this.populateForm();
      }
    }, error => {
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
    if(selectedValue === "plain")
      {
      dataFormArray.get('isSecret')?.setValue(false);    
      dataFormArray.get('isConfig')?.setValue(false);
      }
    if(selectedValue === "secret")
    {
      dataFormArray.get('isSecret')?.setValue(true);
      dataFormArray.get('isConfig')?.setValue(false);
      
    }
    else if(selectedValue === "configMap")
    {
      dataFormArray.get('isSecret')?.setValue(false);
      dataFormArray.get('isConfig')?.setValue(true);
      
    }
  }

  updateResources():void{
    const data = {
      data:{
      ram:{
        min: this.editDeploymentForm.value.resources.memory.requested,
        max: this.editDeploymentForm.value.resources.memory.limits
      },
      cpu:{
        min: this.editDeploymentForm.value.resources.cpu.requested,
        max: this.editDeploymentForm.value.resources.cpu.limits,
      },
      storage:{
        min: this.editDeploymentForm.value.resources.ephemeralStorage.requested,
        max: this.editDeploymentForm.value.resources.ephemeralStorage.limits,
      }
    }
    }
    this.http.updateResources(this.envId, this.deploymentId, data).subscribe((res: any) => {
      if (res.success) {
        this.toaster.success('Updated Successfully');
        this.router.navigate(['/deployment']);
      } else {
        this.toaster.error(res.message)
      }
    }, error => {
    });
  }

  updateEnvironmentVariables():void{
    const transformedData = this.transformData(this.editDeploymentForm.value.data);
    const data = {
      data: transformedData
    }
    this.http.updateEnvironmentVariables(this.envId, this.deploymentId, data).subscribe((res: any) => {
      if (res.success) {
        this.toaster.success('Updated Successfully');
        this.router.navigate(['/deployment']);
      } else {
        this.toaster.error(res.message)
      }
    }, error => {
    });
  }

  private transformData(dataArray: any[]): any {
    const result = {
        secretName: [] as string[],
        configMapName: [] as string[]
    };
    dataArray.forEach(item => {
      if (item.isSecret) {
        result.secretName.push(item.value);
      }
      if (item.isConfig) {
        result.configMapName.push(item.value);
      }
    });
    return result;
  }

  updateDeployment():void{
    const data = {
      data:{
      replicas: this.editDeploymentForm.value.replicaCount
      }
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
