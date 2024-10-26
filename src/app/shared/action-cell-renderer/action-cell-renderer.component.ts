import { CommonModule } from '@angular/common';
import { Component, ElementRef, Renderer2 } from '@angular/core';
import { ICellRendererAngularComp } from 'ag-grid-angular';

@Component({
  selector: 'app-action-cell-renderer',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './action-cell-renderer.component.html',
  styleUrl: './action-cell-renderer.component.scss'
})
export class ActionCellRendererComponent implements ICellRendererAngularComp {
  params: any;
  menuOpen: boolean = false;

  constructor(private el: ElementRef, private renderer: Renderer2) { }

  agInit(params: any): void {
    this.params = params;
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
      case 'refreshRow':
        this.scale(this.params.data)
        break;
    }
  }
  toggleMenu(): void {
    this.menuOpen = !this.menuOpen;
  }
  edit(data: any) { }
  delete(data: any) { }
  scale(data: any) { }
  refreshRow(data: any) { }
}