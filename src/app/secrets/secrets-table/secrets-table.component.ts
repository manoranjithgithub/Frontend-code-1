import { Component, Input, OnInit } from '@angular/core';

import { AgGridModule } from 'ag-grid-angular';
import { ColDef, GridOptions } from 'ag-grid-community';
import { CommonModule } from '@angular/common';
import { SharedService } from 'src/app/services/shared.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-secrets-table',
  standalone: true,
  imports: [CommonModule,AgGridModule],
  templateUrl: './secrets-table.component.html',
  styleUrl: './secrets-table.component.scss'
})
export class SecretsTableComponent implements OnInit{
  paginationPageSize = 20;
  gridApi: any;
  gridOptions: GridOptions = {
    overlayLoadingTemplate: `
      <div class="ag-overlay-loading-center">
        <div class="spinner"></div>
      </div>
    `,
    onGridReady: (params) => this.onGridReady(params),
  };
  columnDefs: ColDef[] = [
    {
      headerName: 'Name', field: 'name', sort: 'desc', sortable: true, filter: true, flex: 1,
      cellStyle: { cursor: 'pointer', textDecoration: 'underline', color: '#39f' }
    },
    {
      headerName: 'Created At',
      field: 'createdAt',
      sortable: true,
      filter: false,
      flex: 1,
      valueFormatter: (params: any) => this.formatDate(params.value)
    },
    {
      headerName: 'Actions',
      cellRenderer: (params: any) => this.createActionButtons(params.data),
      width: 150
    }
  ];

  @Input() rowData:any;
  tableTheme = 'ag-theme-alpine';

  constructor(private sharedService:SharedService, private router:Router){
    this.tableTheme = JSON.parse(`${localStorage.getItem('selectedTheme')}`)
  }

  ngOnInit(): void {
    this.sharedService.valueChange$.subscribe(value => {
      this.tableTheme = value;
    });
  }
  onGridReady(params: any) {
    this.gridApi = params.api;
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  }

  createActionButtons(data: any): HTMLElement {
    const container = document.createElement('div');
    container.className = 'action-buttons';

    const editButton = this.createButton('btn bi bi-pencil text-dark', () => this.router.navigate(['/create-secret'], { queryParams: { id: data.name, view: false } }));
    const viewButton = this.createButton('btn bi bi-eye text-info', () => this.router.navigate(['/create-secret'], { queryParams: { id: data.name, view: true } }));

    container.appendChild(editButton);
    container.appendChild(viewButton);

    return container;
  }
  createButton(className: string, onClick: () => void): HTMLButtonElement {
    const button = document.createElement('button');
    button.className = className;
    button.addEventListener('click', onClick);
    return button;
  }
  onFilterTextBoxChanged() {
    this.gridApi.setGridOption(
      "quickFilterText",
      (document.getElementById("filter-text-box") as HTMLInputElement).value,
    );
  }
}
