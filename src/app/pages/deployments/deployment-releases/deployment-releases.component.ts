import { Component, OnInit } from '@angular/core';
import {
  AccordionButtonDirective,
  AccordionComponent,
  AccordionItemComponent,
  TemplateIdDirective,
  CalloutComponent,
  DropdownComponent,
  DropdownItemDirective,
  DropdownMenuDirective,
  DropdownToggleDirective
} from '@coreui/angular';
import { DeploymentsService } from '../deployment.service';
import { AgGridTableComponent } from '../../../shared/components/ag-grid-table/ag-grid-table.component';
import { AgGridModule } from 'ag-grid-angular';
import { ToastrService } from 'ngx-toastr';
import { CommonModule } from '@angular/common';
import { SharedService } from '../../../shared/services/shared.service';

@Component({
  selector: 'app-deployment-releases',
  standalone: true,
  imports: [AccordionComponent,
    AccordionItemComponent,
    TemplateIdDirective,
    AccordionButtonDirective,
    CalloutComponent, AgGridModule, AgGridTableComponent, CommonModule,
    DropdownComponent, DropdownItemDirective, DropdownMenuDirective, DropdownToggleDirective],
  providers: [DeploymentsService],
  templateUrl: './deployment-releases.component.html',
  styleUrl: './deployment-releases.component.scss'
})
export class DeploymentReleasesComponent implements OnInit {

  deploymentdetails: any;
  active: any = [];
  history: any = [];
  deploymentLogs: string = '';
  showActiveLogs: boolean = false;
  showHistoryLogs: boolean = false;
  selectedHistoryId: string = '';
  constructor(private deploymentService: DeploymentsService, private sharedService: SharedService, private toaster: ToastrService,) { }

  ngOnInit(): void {
    this.sharedService.deploymentData$.subscribe(data => {
      if (data) {
        this.deploymentdetails = data;
        this.getReleasesByDeploymentId();
      }
    });
  }

  onOptionSelected(event: Event, releaseId: string, sectionName: string): void {
    const moreOptions = event.target as HTMLSelectElement;
    const selectedValue = moreOptions.value;
    this.onActionSelected(selectedValue, releaseId, sectionName);
    if (selectedValue !== "three-dots") {
      moreOptions.options[0].text = '⋮';
      moreOptions.value = "three-dots";
    }
  }

  onActionSelected(action: any, releaseId: string, sectionName: string): void {
    switch (action) {
      case 'view':
        this.viewDeploymentLogs(releaseId, sectionName);
        break;
      case 'redeploy':
        this.redeployDeployment();
        break;
      case 'pause':
        this.pauseDeployment();
        break;
    }
  }

  viewDeploymentLogs(releaseId: string, sectionName: string): void {
    this.deploymentService.viewDeploymentLogs(releaseId).subscribe((res: any) => {
      if (res.status === "success") {
        this.deploymentLogs = res.data;
        if (sectionName === 'active') {
          this.showActiveLogs = true;
          this.showHistoryLogs = false;
        }
        else if (sectionName === 'history') {
          this.selectedHistoryId = releaseId;
          this.showHistoryLogs = true;
          this.showActiveLogs = false;
        }
        else {
          this.showActiveLogs = false;
          this.showHistoryLogs = false;
        }
      }
    },
      err => {
        this.toaster.error('Error viewing deployment logs');
        console.error(err);
      });
  }

  redeployDeployment(): void {
    const req = {
      //stageToExecute: "Redeploy",
      stageToExecute: "BuildDeploy",
    }
    this.deploymentService.updateDeployment(this.deploymentdetails?.id, req).subscribe((res: any) => {
      if (res.status === "Success") {
        this.toaster.success(res.message);
      }
    },
      err => {
        this.toaster.error('Error redeploying deployment');
        console.error(err);
      });
  }

  pauseDeployment(): void {
    const req = {
      replicas: 0,
      stageToExecute: "Deploy",
    }
    this.deploymentService.updateDeployment(this.deploymentdetails?.id, req).subscribe((res: any) => {
      if (res.status === "Success") {
        this.toaster.success(res.message);
      }
    },
      err => {
        this.toaster.error('Error in pause deployment');
        console.error(err);
      });
  }

  getReleasesByDeploymentId(): void {
    this.deploymentService.getReleasesByDeploymentId(this.deploymentdetails?.id).subscribe((res: any) => {
      [this.active, ...this.history] = res.data;
    });
  }
}
