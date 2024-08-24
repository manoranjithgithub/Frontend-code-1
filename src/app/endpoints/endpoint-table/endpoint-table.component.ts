import { CommonModule } from '@angular/common';
import { Component, Input, input, OnInit } from '@angular/core';
import { Router } from '@angular/router';

import { AgGridModule } from 'ag-grid-angular';
import { ColDef, GridOptions, GridApi, CellClickedEvent } from 'ag-grid-community';
import { SharedService } from 'src/app/services/shared.service';
import { LoaderComponent } from 'src/app/loader/loader.component';

@Component({
  selector: 'app-endpoint-table',
  standalone: true,
  imports: [CommonModule, AgGridModule,LoaderComponent],
  templateUrl: './endpoint-table.component.html',
  styleUrl: './endpoint-table.component.scss'
})
export class EndpointTableComponent implements OnInit {
  paginationPageSize = 20;
  gridApi!: GridApi;
  gridOptions: GridOptions = {
   
    onGridReady: params => this.onGridReady(params),
  };
  columnDefs: ColDef[] = [
    {
      headerName: 'Name', field: 'name', sortable: true, filter: true, flex: 1,
      cellStyle: { cursor: 'pointer', textDecoration: 'underline', color: '#39f' },
      onCellClicked: (event: CellClickedEvent) =>
        this.gotoAction(event.data)
    },
    {
      headerName: 'Endpoint', field: 'host', sortable: true, flex: 1,
      cellStyle: { cursor: 'pointer', textDecoration: 'underline', color: '#39f' },
      onCellClicked: (event: CellClickedEvent) =>
        this.openHost(event.data)
    },
    {
      headerName: 'Authentication',
      field: 'authentication',
      sortable: true,
      flex: 1,
      cellRenderer: (params: any) => {
        const status = params.value
          ? { text: 'Authenticated', class: 'badge-success' }
          : { text: 'Not Authenticated', class: 'badge-danger' };

        return `<span class="badge ${status.class}">${status.text}</span>`;
      },
      cellStyle: { textAlign: 'left' }
    },
    {
      headerName: 'Created At',
      sortable:true,
      sort:'desc',
      width: 150
    }

  ];

  @Input() rowData: any[] = [];
  tableTheme = 'ag-theme-alpine';

  constructor(private sharedService: SharedService, private router:Router) {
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
  statusCellStyle(params: any): { backgroundColor?: string; color?: string } {
    const authentication = params.data.authentication;
    const style: { backgroundColor?: string; color?: string } = {};

    if (authentication) {
      style.color = 'darkgreen';
    } else {
      style.color = 'red';
    }

    return style;
  }
  gotoAction(params: any) {
    this.router.navigate(['/create-endpoint'], { queryParams: { id: params.name } })
  }
  openHost(params: any) {
    window.open(`https://${params?.host}`, '_blank');
  }
}
