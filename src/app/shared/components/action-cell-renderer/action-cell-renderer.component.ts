import { CommonModule } from '@angular/common';
import { Component, ElementRef, Renderer2, ViewChild } from '@angular/core';
import { ICellRendererAngularComp } from 'ag-grid-angular';
import { ConfirmationModalComponent } from '../modal/confirmation-modal/confirmation-modal.component';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { DeploymentsService } from '../../services/deployments.service';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { SharedService } from '../../services/shared.service';
import { ModalComponent } from '../model/model.component';
import { FormsModule, NgModel } from '@angular/forms';
import { DropdownComponent, DropdownItemDirective, DropdownMenuDirective, DropdownToggleDirective } from '@coreui/angular';

@Component({
  selector: 'app-action-cell-renderer',
  imports: [CommonModule, ModalComponent, FormsModule,
    DropdownComponent, DropdownItemDirective, DropdownMenuDirective, DropdownToggleDirective,
  ],
  standalone: true,
  templateUrl: './action-cell-renderer.component.html',
  styleUrl: './action-cell-renderer.component.scss'
})
export class ActionCellRendererComponent implements ICellRendererAngularComp {

  params: any;
  additionalParam: string = '';
  envId: string = '';
  replicaCount: number = 0;
  toolName: any;
  toolsDetails: any;
  @ViewChild('scaleDeploymentsModel') private scaleDeploymentsModel!: ModalComponent;

  public scaleDeploymentsModelConfig: any = {
    modalTitle: 'Scale Deployment',
    width: '500px',
    height: '1500px',
    hideDismissButton: () => true,
    hideCloseButton: () => true
  };

  constructor(private el: ElementRef, private renderer: Renderer2, private modalService: NgbModal,
    private http: DeploymentsService, private route: Router, private toaster: ToastrService, private sharedService: SharedService
  ) {
    const storedValue = this.sharedService.getCookie('environment');
    if (storedValue) {
      this.envId = JSON.parse(storedValue).id;
    }
  }

  agInit(params: any): void {
    this.params = params;
    this.additionalParam = params.additionalParam;
  }

  refresh(params: any): boolean {
    this.params = params;
    return true;
  }

  onOptionSelected(event: Event): void {
    const moreOptions = event.target as HTMLSelectElement;
    const selectedValue = moreOptions.value;
    this.onActionSelected(selectedValue);
    if (selectedValue !== "three-dots") {
      moreOptions.options[0].text = '⋮';
      moreOptions.value = "three-dots";
    }
  }

  onActionSelected(action: any): void {
    switch (action) {
      case 'edit':
        this.edit(this.params.data)
        break;
      case 'delete':
        this.delete(this.params.data)
        break;
      case 'view':
        this.view(this.params.data)
        break;
      case 'restart':
        this.restart(this.params.data)
        break;
    }
  }


  edit(data: any) {
    if (this.additionalParam === "deployment") {
      this.route.navigate(['/edit-deployment'], { queryParams: { id: data.name } });
    }

      if (this.additionalParam === "tools") {
        this.route.navigate(['/edit-tool'], { queryParams: { selectedEdit: data.name } });
      }
  }

  delete(data: any) {
    this.toolsDetails = data;
    this.envId = this.toolsDetails.namespace;
    this.toolName = this.toolsDetails.name;
    this.openConfirmationDialog();
  }

  scale(data: any) {
    this.scaleDeploymentsModel.open();
    if (this.additionalParam === "deployment") {
      const req = this.params.data;
      this.replicaCount = req.replicas;
    }
  }

  scaleDeployment() {
    const data = {
      data: {
        replicas: this.replicaCount
      }
    }
    this.http.updateDeployment(this.envId, this.params.data.name, data).subscribe((res: any) => {
      if (res.success) {
        this.toaster.success('Successfully scaled');
        this.closeModal();
      }
    });
  }


  restart(data: any) {
    console.log(data)
    if (this.additionalParam === "deployment") {
      const req = this.params.data;
      this.http.restartDeployment(this.envId, this.params.data.name, req).subscribe((res: any) => {
        if (res.success) {
          this.toaster.success('Successfully initiated');
          console.log("Restarted at", res.data?.restartedAt);
        }
      });
    }
  }

  openConfirmationDialog() {
    const modalRef = this.modalService.open(ConfirmationModalComponent);
    modalRef.componentInstance.selectedItem = '';
    modalRef.componentInstance.message = 'Are you sure you want to proceed?';

    modalRef.result.then(
      (result) => {
        if (result) {
          if (this.additionalParam === "deployment") {
            this.http.deleteDeployments(this.envId, this.params.data.name).subscribe((res: any) => {
              if (res.success) {
                this.toaster.success('Deleted Successfully');
                window.location.reload();
              }
            });

          }
          if (this.additionalParam === "tools") {
            this.http.deleteTools(this.envId, this.toolName).subscribe((res: any) => {
              if (res.status) {
                this.toaster.success('Deleted Successfully');
                window.location.reload();
              }
            });
          }
        } else {
          console.log('Cancelled delete!');
        }
      });
  }

  closeModal() {
    this.scaleDeploymentsModel.close();
  }

  view(data: any) {
      console.log("additionalParamView", this.additionalParam);
      console.log("View data", data.name);
      if (this.additionalParam === "tools") {
        this.route.navigate(['/view-tool'], { queryParams: { selectedView: data.name } });
      }
  }
}