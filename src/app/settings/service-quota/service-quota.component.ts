import { Component } from '@angular/core';
import { CardBodyComponent,CardComponent,CardGroupComponent,NavComponent, NavItemComponent, NavLinkDirective, TabContentRefDirective, TabContentComponent, RoundedDirective, TabPaneComponent,
  FormControlDirective,  FormCheckInputDirective,
  FormCheckLabelDirective, FormDirective, FormCheckComponent
 } from '@coreui/angular';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { DeploymentsService } from 'src/app/services/deployments.service';
import { SharedService } from 'src/app/services/shared.service';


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

  envId:string = '';
  deployments:number = 0;
  maxDeployments:number = 0;

  secrets:number = 0;
  maxSecrets:number=0;

  configMaps:number = 0;
  maxConfigMaps:number=0;

  endpoints:number = 0;
  maxEndpoints:number=0;

  constructor(private http:DeploymentsService, private shared:SharedService){
    this.envId = JSON.parse(`${this.shared.getCookie('environment')}`).id;
  }

  ngOnInit() : void{
    this.http.getServiceQuota(this.envId).subscribe(
      (res: any) => {
          console.log(res);
          //this.deployments = res.data.deployments.current_count;
          this.maxDeployments = res.data.deployments.max_count;

         // this.secrets = res.data.secrets.current_count;
          this.maxSecrets = res.data.secrets.max_count;

          //this.configMaps = res.data.configMaps.current_count;
          this.maxConfigMaps = res.data.configMaps.maxCount;

          //this.endpoints = res.data.endpoints.current_count;
          this.maxEndpoints = res.data.endpoints.max_count;
       },
      error => {
        console.error('Error:', error);
      });
  }
  
  updateDeploymentsSlider(event:Event){
    const value = (event.target as HTMLInputElement).value;
    this.deployments = Number(value);   
  }

  updateSecretsSlider(event:Event){
    const value = (event.target as HTMLInputElement).value;
    this.secrets = Number(value);   
  }

  updateConfigmapsSlider(event:Event){
    const value = (event.target as HTMLInputElement).value;
    this.configMaps = Number(value);   
  }

  updateEndpointsSlider(event:Event){
    const value = (event.target as HTMLInputElement).value;
    this.endpoints = Number(value);   
  }
  
}
