import { CommonModule } from '@angular/common';
import { Component, ElementRef, Renderer2 } from '@angular/core';
import { ICellRendererAngularComp } from 'ag-grid-angular';
import { ConfirmationModalComponent } from '../modal/confirmation-modal/confirmation-modal.component';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { DeploymentsService} from 'src/app/services/deployments.service';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { SharedService } from 'src/app/services/shared.service';

@Component({
  selector: 'app-action-cell-renderer',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './action-cell-renderer.component.html',
  styleUrl: './action-cell-renderer.component.scss'
})
export class ActionCellRendererComponent implements ICellRendererAngularComp {
 
  params: any;
  additionalParam: string = '';
  envId: string = '';

  constructor(private el: ElementRef, private renderer: Renderer2, private modalService: NgbModal,
    private http: DeploymentsService, private route: Router, private toaster:ToastrService, private sharedService: SharedService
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

  onOptionSelected(event: Event) : void{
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
      case 'scale':
        this.scale(this.params.data)
        break;
      case 'restart':
        this.restart(this.params.data)
        break;
    }
  }
  

  edit(data: any) { 
    if (this.additionalParam === "deployment") { 
      this.route.navigate(['/edit-deployment'],{ queryParams: { id: data.name} });
    }
  }

  delete(data: any) {
    this.openConfirmationDialog();
  }

  scale(data: any) { }
  
  restart(data: any) { 
    if (this.additionalParam === "deployment") {  
      const req=this.params.data;     
      this.http.restartDeployment(this.envId,this.params.data.name,req).subscribe((res: any) => {
        if (res.success) {
          this.toaster.success('Successfully initiated');
          console.log("Restarted at",res.data?.restartedAt);
         // window.location.reload();
        }
      });
    }
  }

  openConfirmationDialog() {
    const modalRef = this.modalService.open(ConfirmationModalComponent);
    modalRef.componentInstance.message = 'Are you sure you want to proceed?';

    modalRef.result.then(
      (result) => {
          if (result) {
            if (this.additionalParam === "deployment") {             
                this.http.deleteDeployments(this.envId,this.params.data.name).subscribe((res: any) => {
                  if (res.success) {
                    this.toaster.success('Delete Successfully');
                    window.location.reload();
                    //this.route.navigate(['/deployment']);
                    //this.gridApi.refreshCells({ force: true });
                  }
                });

          }

        } else {
          console.log('Cancelled delete!');
        }
      });
  }

 
}