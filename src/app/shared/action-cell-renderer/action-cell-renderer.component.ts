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
  menuOpen: boolean = false;

  constructor(private el: ElementRef, private renderer: Renderer2, private modalService: NgbModal) { }

  agInit(params: any): void {
    this.params = params;
    this.additionalParam = params.additionalParam;
    this.renderer.listen('document', 'click', (event) => {
      if (!this.el.nativeElement.contains(event.target)) {
        this.menuOpen = false;
      }
    });
  }

  refresh(params: any): boolean {
    this.params = params;
    return true;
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
  toggleMenu(): void {
    this.menuOpen = !this.menuOpen;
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