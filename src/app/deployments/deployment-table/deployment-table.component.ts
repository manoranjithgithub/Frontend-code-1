import { CommonModule } from '@angular/common';
import { Component, Input, OnInit } from '@angular/core';
import { AgGridModule } from 'ag-grid-angular';
import { ColDef, GridOptions, GridApi } from 'ag-grid-community';
import { SharedService } from 'src/app/services/shared.service';
import { IAthlete } from 'src/app/shared/modal/list-item.model';

@Component({
  selector: 'app-deployment-table',
  standalone: true,
  imports: [CommonModule,AgGridModule],
  templateUrl: './deployment-table.component.html',
  styleUrl: './deployment-table.component.scss'
})
export class DeploymentTableComponent implements OnInit {

  tableTheme = 'ag-theme-alpine';
  paginationPageSize = 20;

  columnDefs: ColDef[] = [
    {
      headerName: 'Name', field: 'name', sortable: true, filter: true, flex: 1,
      cellStyle: { cursor: 'pointer', textDecoration: 'underline', color: '#39f' }
    },
    {
      headerName: 'Status',
      field: 'availableReplicas',
      sortable: true,
      filter: false,
      flex: 1,
      cellRenderer: (params: any) => this.statusCellRenderer(params),
      cellStyle: { textAlign: 'center' }
    },
    { headerName: 'Replicas', field: 'replicas', sortable: true, filter: false, flex: 1 },
    {
      headerName: 'Created At',
      field: 'createdAt',
      sortable: true,
      filter: false,
      flex: 1,
      sort: 'desc',
      valueFormatter: (params: any) => this.formatDate(params.value)
    }
  ];

  @Input() rowData:any;
  gridOptions: GridOptions = {
    overlayLoadingTemplate: `
      <div class="ag-overlay-loading-center">
        <div class="spinner"></div>
      </div>
    `,
    onGridReady: (params) => this.onGridReady(params),
  };
  private gridApi!: GridApi<IAthlete>;

  constructor(private sharedService: SharedService) {
    this.tableTheme = JSON.parse(`${localStorage.getItem('selectedTheme')}`)
  }
  ngOnInit(): void {
    this.sharedService.valueChange$.subscribe(value => {
      this.tableTheme = value;
    });
  }
  onFilterTextBoxChanged() {
    this.gridApi.setGridOption(
      "quickFilterText",
      (document.getElementById("filter-text-box") as HTMLInputElement).value,
    );
  }
  onGridReady(params: any): void {
    this.gridApi = params.api;
  }

  statusCellRenderer(params: any): string {
    const { availableReplicas, replicas } = params.data;
    const status = availableReplicas === replicas
      ? { text: 'Running', class: 'badge-success' }
      : availableReplicas > 0
        ? { text: 'Degraded', class: 'badge-warning' }
        : { text: 'Down', class: 'badge-danger' };

    return `<span class="badge ${status.class}">${status.text}</span>`;
  }



  formatDate(dateString: string): string {
    const date = new Date(dateString);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  }
}
