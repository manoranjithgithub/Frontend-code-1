import { Component } from '@angular/core';
import { CardBodyComponent,CardComponent,CardGroupComponent,NavComponent, NavItemComponent, NavLinkDirective, TabContentRefDirective, TabContentComponent, RoundedDirective, TabPaneComponent,
  FormControlDirective,  FormCheckInputDirective,
  FormCheckLabelDirective, FormDirective, FormCheckComponent
 } from '@coreui/angular';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';


@Component({
  selector: 'app-service-quota',
  standalone: true,
  imports: [CardGroupComponent, CardComponent, CardBodyComponent, NavComponent, NavItemComponent, NavLinkDirective,
    TabContentRefDirective, TabContentComponent, TabPaneComponent,FormControlDirective,
    FormCheckInputDirective,FormCheckLabelDirective, FormDirective, FormCheckComponent,ReactiveFormsModule,FormsModule
    ],
  templateUrl: './service-quota.component.html',
  styleUrl: './service-quota.component.scss'
})
export class ServiceQuotaComponent {

  deploymentsCount:number = 60;
  secretsCount:number = 40;
  configMapsCount:number = 30;
  endpointsCount:number = 20;
  
  updateDeploymentsSlider(event:Event){
    const value = (event.target as HTMLInputElement).value;
    this.deploymentsCount = Number(value);   
  }

  updateSecretsSlider(event:Event){
    const value = (event.target as HTMLInputElement).value;
    this.secretsCount = Number(value);   
  }

  updateConfigmapsSlider(event:Event){
    const value = (event.target as HTMLInputElement).value;
    this.configMapsCount = Number(value);   
  }

  updateEndpointsSlider(event:Event){
    const value = (event.target as HTMLInputElement).value;
    this.endpointsCount = Number(value);   
  }
  
}
