import { Component, HostListener, OnInit, ViewChild } from '@angular/core';
import {
  AccordionButtonDirective,
  AccordionComponent,
  AccordionItemComponent,
  TemplateIdDirective,
  CalloutComponent,
  DropdownComponent,
  DropdownItemDirective,
  DropdownMenuDirective,
  DropdownToggleDirective,
  NavComponent,
  NavItemComponent,
  NavLinkDirective,
  TabContentRefDirective,
  TabContentComponent,
  TabPaneComponent
} from '@coreui/angular';
import { DeploymentsService } from '../deployment.service';
import { AgGridTableComponent } from '../../../shared/components/ag-grid-table/ag-grid-table.component';
import { AgGridModule } from 'ag-grid-angular';
import { ToastrService } from 'ngx-toastr';
import { CommonModule } from '@angular/common';
import { SharedService } from '../../../shared/services/shared.service';
import { ActivatedRoute } from '@angular/router';
import { ModalComponent } from '../../../shared/components/model/model.component';

@Component({
  selector: 'app-deployment-releases',
  standalone: true,
  imports: [AccordionComponent,
    AccordionItemComponent,
    TemplateIdDirective,
    AccordionButtonDirective,
    CalloutComponent, AgGridModule, AgGridTableComponent, CommonModule, ModalComponent,
    DropdownComponent, DropdownItemDirective, DropdownMenuDirective, DropdownToggleDirective,
    NavComponent, NavItemComponent, NavLinkDirective,
    TabContentRefDirective, TabContentComponent, TabPaneComponent],
  providers: [DeploymentsService],
  templateUrl: './deployment-releases.component.html',
  styleUrl: './deployment-releases.component.scss'
})
export class DeploymentReleasesComponent implements OnInit {

  deploymentdetails: any;
  active: any = [];
  history: any = [];
  selectedHistoryId: string = '';
  steps: {
    title: string;
    status: 'success' | 'failed' | 'pending' | 'in-process';
    time: string;
    message?: string;
  }[] = [];


  @ViewChild('logsModal') private logsModal!: ModalComponent;

  public logsModalConfig: any = {
    modalTitle: 'View log',
    width: '780px',
    height: 'auto',
    hideDismissButton: () => true,
    hideCloseButton: () => false
  };
  isLightMode: boolean = false;
  openDropdown: 'active' | 'history' | null = null;
  realeseId: string = '';
  pageSize = 30;
  currentPage = 1;
  deploymentLogs: { timestamp: string; message: string }[] = [];

  paginatedLogs: { timestamp: string; message: string }[] = [];


  constructor(private deploymentService: DeploymentsService, private sharedService: SharedService,
    private toaster: ToastrService, private ac: ActivatedRoute) { }

  ngOnInit(): void {
    // this.sharedService.deploymentData$.subscribe(data => {
    //   if (data) {
    //     this.deploymentdetails = data;
    //     this.getReleasesByDeploymentId();
    //   }
    // });
    this.ac.queryParams.subscribe(params => {
      const depolyementId = params['id']
      this.deploymentService.getDeploymentById(depolyementId).subscribe((res: any) => {
        console.log(res)
        this.deploymentdetails = res.data;
        this.getReleasesByDeploymentId();
        // this.steps = [
        //   {
        //     title: "Initialisation",
        //     status: "success",
        //     time: "00.23",
        //     message: ""
        //   },
        //   {
        //     title: "Build › Build image",
        //     status: "failed",
        //     time: "00.23",
        //     message: "Failed to build an image. Please check the build logs for more details."
        //   },
        //   {
        //     title: "Deploy",
        //     status: "pending",
        //     time: "00.18",
        //     message: ""
        //   },
        //   {
        //     title: "Post-deploy",
        //     status: "pending",
        //     time: "00.11",
        //     message: ""
        //   }
        // ]
      });
    });

  }

  onOptionSelected(selectedValue: string, releaseId: string, sectionName: string): void {
    // const moreOptions = event.target as HTMLSelectElement;
    // const selectedValue = moreOptions.value;
    this.onActionSelected(selectedValue, releaseId, sectionName);
    // if (selectedValue !== "three-dots") {
    //   moreOptions.options[0].text = '⋮';
    //   moreOptions.value = "three-dots";
    // }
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
    this.openModal();
    this.realeseId = releaseId;
    this.getLogData('build');
    // this.deploymentService.viewDeploymentLogs(releaseId).subscribe((res: any) => {
    //   if (res.status === "success") {
    //     this.deploymentLogs = res.data.map((line: any) => {
    //       const splitIndex = line.indexOf(' ');
    //       return {
    //         timestamp: line.slice(0, splitIndex),
    //         message: line.slice(splitIndex + 1)
    //       };
    //     });
    //     console.log(this.deploymentLogs)

    //   }
    // },
    //   err => {
    //     this.toaster.error('Error viewing deployment logs');
    //     console.error(err);
    //   });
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
      console.log(res);
      [this.active, ...this.history] = res.data;
      const currentStatus = this.active.status === "Building" ? true : false;
      const buildStatus = this.active.status === "Build Failed" ? "failed" : "success";
      const deployStatus = this.active.status === "Deploy Failed"
        ? "failed"
        : buildStatus === "failed"
          ? "pending"
          : "success";
      this.steps = [
        {
          title: "Initialisation",
          status: "success",
          time: this.active.created_at,
          message: ""
        },
        {
          title: currentStatus ? "Buliding..." : `Build ${buildStatus === 'failed' ? '› Build image' : ''}`,
          status: currentStatus ? "in-process" : buildStatus,
          time: currentStatus ? "" : this.active.updated_at,
          message: currentStatus
            ? ""
            : buildStatus === "failed"
              ? "Failed to build an image. Please check the build logs for more details."
              : ""
        },
        {
          title: "Deploy",
          status: currentStatus ? "pending" : deployStatus,
          time: currentStatus || buildStatus === 'failed' ? "" : this.active.updated_at,
          message: currentStatus
            ? ""
            : deployStatus === "failed"
              ? "Failed to Deploy. Please check the build logs for more details."
              : ""
        },
        {
          title: "Post-deploy",
          status: currentStatus ? "pending" : deployStatus,
          time: currentStatus || buildStatus === 'failed' ? "" : this.active.updated_at,
          message: ""
        }
      ];
    });
    //  time: this.getDuration(this.active.created_at, this.active.updated_at),
  }
  hasFailedStatus(): boolean {
    return this.steps.some(s => s.status === 'failed');
  }
  getStatusClass(status: string): string {
    const map: Record<string, string> = {
      'Initiated': 'pending',
      'Building': 'in-process',
      'Deploying': 'success',
      'Active': 'success',
      'Running': 'success',
      'Paused': 'paused',
      'Superseded': 'paused',
      'Deploy Failed': 'failed',
      'Build Failed': 'failed',
      'Build Timeout': 'warning',
      'Deploy Timeout': 'warning'
    };
    return map[status] || 'pending';
  }
  getIcons(status: string) {

    const map: Record<string, string> = {
      'Initiated': 'bi-check-circle-fill',
      'Building': 'bi-check-circle-fill',
      'Deploying': 'bi-check-circle-fill',
      'Active': 'bi-check-circle-fill',
      'Paused': 'bi-pause-circle-fill',
      'Superseded': 'bi-pause-circle-fill',
      'Deploy Failed': 'bi-x-circle-fill',
      'Build Failed': 'bi-x-circle-fill',
      'Build Timeout': 'bi-x-circle-fill',
      'Deploy Timeout': 'bi-x-circle-fill'
    };
    return map[status] || '';
  }

  getClassList(status: string): string {
    return `${this.getIcons(status)} ${this.getStatusClass(status)}`;
  }

  openModal() {
    this.logsModal.open('right');
  }
  getLogData(type: string) {
    if (type && this.realeseId) {
      this.deploymentService.getDeploymentLogs(this.realeseId, type).subscribe((res: any) => {
        if (res.status.toLowerCase() === 'success') {
          this.deploymentLogs = res.data.map((line: any) => {
            const splitIndex = line.indexOf(' ');
            return {
              timestamp: line.slice(0, splitIndex),
              message: line.slice(splitIndex + 1)
            };
          });
          this.updatePaginatedLogs();
        } else {
          this.toaster.error(res.message);
        }
      })

    } else {
      this.toaster.error('Invalid release ID or type');
    }
  }
  toggleMode(event: Event) {
    this.isLightMode = !this.isLightMode;
  }

  toggleDropdown(source: 'active' | 'history', event: MouseEvent): void {
    event.stopPropagation();
    this.openDropdown = this.openDropdown === source ? null : source;
  }

  @HostListener('document:click')
  onOutsideClick(): void {
    this.openDropdown = null;
  }

  get totalPages(): number {
    return Math.ceil(this.deploymentLogs.length / this.pageSize);
  }

  updatePaginatedLogs(): void {
    const end = this.currentPage * this.pageSize;
    this.paginatedLogs = this.deploymentLogs.slice(0, end);
  }
  onScroll(event: Event): void {
    const target = event.target as HTMLElement;

    const threshold = 150; // pixels from bottom to trigger load
    const position = target.scrollTop + target.clientHeight;
    const height = target.scrollHeight;

    if (height - position < threshold && this.currentPage < this.totalPages) {
      this.currentPage++;
      this.updatePaginatedLogs();
    }
  }
    // previousPage(): void {
    //   if (this.currentPage > 1) {
    //     this.currentPage--;
    //     this.updatePaginatedLogs();
    //   }
    // }

    // nextPage(): void {
    //   if (this.currentPage < this.totalPages) {
    //     this.currentPage++;
    //     this.updatePaginatedLogs();
    //   }
    // }
    getDuration(start: string, end: string): string {
      const startTime = new Date(start).getTime();
      const endTime = new Date(end).getTime();
      const duration = Math.floor((endTime - startTime) / 1000); // seconds
      const minutes = Math.floor(duration / 60).toString().padStart(2, '0');
      const seconds = (duration % 60).toString().padStart(2, '0');
      return `${minutes}.${seconds}`;
    }
  }
