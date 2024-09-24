import { Component, OnDestroy, OnInit } from '@angular/core';
import {Router, ActivatedRoute} from '@angular/router';
import { DeploymentsService } from 'src/app/services/deployments.service';
import { SharedService } from 'src/app/services/shared.service';
import {
  ContainerComponent, ShadowOnScrollDirective, InputGroupComponent, InputGroupTextDirective,
  FormControlDirective, CardGroupComponent, CardComponent, CardBodyComponent, FormCheckInputDirective,
  FormCheckLabelDirective, FormDirective, FormCheckComponent
} from '@coreui/angular';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-deployment-logs',
  standalone: true,
  imports: [CardGroupComponent, CardComponent, CardBodyComponent],
  providers: [DeploymentsService, SharedService],
  templateUrl: './deployment-logs.component.html',
  styleUrl: './deployment-logs.component.scss'
})
export class DeploymentLogsComponent implements OnInit , OnDestroy{

  isAutoRefresh: boolean = false;
  envId:string = '';
  deploymentId:string = '';
  deploymentLogs:any = '';
  private subscription: Subscription = new Subscription();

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

    ngOnInit(): void {
      this.http.getDeploymentLogs(this.envId, this.deploymentId,false ).subscribe(
        (data: any) => {
          this.deploymentLogs = data.logs;
         },
        error => {
          console.error('Error:', error);
        });
    }
  

    onPreviousLogsChange(event: Event): void {
    const checkbox = event.target as HTMLInputElement;
    this.http.getDeploymentLogs(this.envId, this.deploymentId,checkbox.checked ).subscribe(
      (res: any) => {
        if(checkbox.checked)
          this.deploymentLogs = res.previousLogs;
        else
          this.deploymentLogs = res.logs + res.previousLogs;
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
    if(this.isAutoRefresh){
      //refreshes logs every 10secs
      setInterval(() =>  {
        this.subscription = this.http.getDeploymentLogs(this.envId, this.deploymentId,false ).subscribe(
          (data: any) => {
            this.deploymentLogs = data.logs;
           
           },
          error => {
            console.error('Error:', error);
          });
      }, 10000);
    }
  }

     ngOnDestroy(): void {
     
       if (this.subscription) {
         this.subscription.unsubscribe();
       }
    }
  
}
