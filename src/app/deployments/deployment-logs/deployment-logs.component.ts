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
  deploymentLogs:string = "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididund ut labore et dolore magna aliqua.";
  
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
    this.http.getDeploymentLogs(this.envId, this.deploymentId,checkbox.checked ).subscribe(
      data => {
        //Todo : Get logs from backend and assign(this.deploymentLogs)
        console.log('Data:', data);
      },
      error => {
        console.error('Error:', error);
      });
  }

  goToDeployments():void{
    window.history.back();
  }

  toggleAutoRefresh() {
    this.isAutoRefresh = !this.isAutoRefresh;
  }
}
