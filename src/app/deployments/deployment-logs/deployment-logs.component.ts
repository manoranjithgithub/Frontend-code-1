import { Component } from '@angular/core';
import {Router, ActivatedRoute} from '@angular/router';
import { DeploymentsService } from 'src/app/services/deployments.service';
import { SharedService } from 'src/app/services/shared.service';
import {
  ContainerComponent, ShadowOnScrollDirective, InputGroupComponent, InputGroupTextDirective,
  FormControlDirective, CardGroupComponent, CardComponent, CardBodyComponent, FormCheckInputDirective,
  FormCheckLabelDirective, FormDirective, FormCheckComponent
} from '@coreui/angular';

@Component({
  selector: 'app-deployment-logs',
  standalone: true,
  imports: [CardGroupComponent, CardComponent, CardBodyComponent],
  providers: [DeploymentsService, SharedService],
  templateUrl: './deployment-logs.component.html',
  styleUrl: './deployment-logs.component.scss'
})
export class DeploymentLogsComponent {

  isAutoRefresh: boolean = false;
  envId:string = '';
  deploymentId:string = '';
  
  constructor(private router:Router,
     private http:DeploymentsService,
      private sharedService:SharedService,
    private activateRoute : ActivatedRoute)
    {
    this.envId = JSON.parse(`${this.sharedService.getCookie('environment')}`).id;

    this.activateRoute.queryParams.subscribe(params => {
      this.deploymentId = params['id'];
      });
    }
  

    onPreviousLogsChange(event: Event): void {
    const checkbox = event.target as HTMLInputElement;
    console.log('Previous Logs:', checkbox.checked);
    this.http.getDeploymentLogs(this.envId, this.deploymentId,checkbox.checked ).subscribe(
      data => {
        console.log('Data:', data);
      },
      error => {
        console.error('Error:', error);
      });
  }

  goToDeployments():void{
    window.history.back();
  }

  // Toggle the switch state
  toggleAutoRefresh() {
    this.isAutoRefresh = !this.isAutoRefresh;
    console.log('Toggle state:', this.isAutoRefresh);
  }
}
