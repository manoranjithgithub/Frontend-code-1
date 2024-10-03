import { Component } from '@angular/core';
import { CardBodyComponent,CardComponent,CardGroupComponent,NavComponent, NavItemComponent, NavLinkDirective, TabContentRefDirective, TabContentComponent, RoundedDirective, TabPaneComponent,
  FormControlDirective,  FormCheckInputDirective,
  FormCheckLabelDirective, FormDirective, FormCheckComponent
 } from '@coreui/angular';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { DeploymentsService } from 'src/app/services/deployments.service';
import { SharedService } from 'src/app/services/shared.service';
import {FormControl,FormGroup,FormBuilder} from '@angular/forms';

interface ServiceQuota{
  deployments:number,
  maxDeployments:number,
  secrets:number,
  maxSecrets:number,
  configMaps:number,
  maxConfigMaps:number,
  endpoints:number,
  maxEndpoints:number
}
@Component({
  selector: 'app-service-quota',
  standalone: true,
  imports: [CardGroupComponent, CardComponent, CardBodyComponent, NavComponent, NavItemComponent, NavLinkDirective,
    TabContentRefDirective, TabContentComponent, TabPaneComponent,FormControlDirective,
    FormCheckInputDirective,FormCheckLabelDirective, FormDirective, FormCheckComponent,ReactiveFormsModule,FormsModule
    ],
  providers:[DeploymentsService],
  templateUrl: './service-quota.component.html',
  styleUrl: './service-quota.component.scss'
})
export class ServiceQuotaComponent {
  serviceQuotaForm!:FormGroup;
  envId:string = '';
  serviceQuota:ServiceQuota ={
    deployments:0,
    maxDeployments:0,
    secrets:0,
    maxSecrets:0,
    configMaps:0,
    maxConfigMaps:0,
    endpoints:0,
    maxEndpoints:0
  }
  constructor(private http:DeploymentsService, private shared:SharedService,private fb: FormBuilder){
    this.envId = JSON.parse(`${this.shared.getCookie('environment')}`).id;
    this.initializeForm();
  }

  initializeForm():void{
    this.serviceQuotaForm = this.fb.group({
      deployments :  [''],
      secrets :  [''],
      configMaps : [''],
      endpoints : ['']
    });
  }

  ngOnInit() : void{
    this.http.getServiceQuota(this.envId).subscribe(
      (res: any) => {
          console.log(res);
      this.serviceQuota = {
         deployments : res.data.deployments.current_count,
         maxDeployments : res.data.deployments.max_count,
         secrets : res.data.secrets.current_count,
         maxSecrets : res.data.secrets.max_count,
         configMaps : res.data.configMaps.current_count,
         maxConfigMaps : res.data.configMaps.maxCount,
         endpoints:res.data.endpoints.current_count,
         maxEndpoints : res.data.endpoints.max_count
          }
       },
      error => {
        console.error('Error:', error);
      });
  }
  
  updateDeploymentsSlider(event:Event){
    const value = (event.target as HTMLInputElement).value;
    this.serviceQuota.deployments = Number(value);   
  }

  updateSecretsSlider(event:Event){
    const value = (event.target as HTMLInputElement).value;
    this.serviceQuota.secrets = Number(value);   
  }

  updateConfigmapsSlider(event:Event){
    const value = (event.target as HTMLInputElement).value;
    this.serviceQuota.configMaps = Number(value);   
  }

  updateEndpointsSlider(event:Event){
    const value = (event.target as HTMLInputElement).value;
    this.serviceQuota.endpoints = Number(value);   
  }
  
  onSubmit() {
    console.log(this.serviceQuotaForm.value);
  }
}
