import { CommonModule } from '@angular/common';
import { Component, ElementRef, Renderer2 } from '@angular/core';
import { ICellRendererAngularComp } from 'ag-grid-angular';
import { ConfirmationModalComponent } from '../modal/confirmation-modal/confirmation-modal.component';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';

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


  constructor(private el: ElementRef, private renderer: Renderer2, private modalService: NgbModal) { }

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
  

  edit(data: any) { }
  delete(data: any) {
    this.openConfirmationDialog();
  }
  scale(data: any) { }
  restart(data: any) { }

  openConfirmationDialog() {
    const modalRef = this.modalService.open(ConfirmationModalComponent);
    modalRef.componentInstance.message = 'Are you sure you want to proceed?';

    modalRef.result.then(
      (result) => {
          if (result) {
            if (this.additionalParam === "deployment") {
            console.log('Confirmed delete!');
          }

        } else {
          console.log('Cancelled delete!');
        }
      });
  }
}