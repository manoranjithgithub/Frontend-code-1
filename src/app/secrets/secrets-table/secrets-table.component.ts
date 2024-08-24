import { Component, Input, OnInit } from '@angular/core';

import { AgGridModule } from 'ag-grid-angular';
import { CellClickedEvent, ColDef, GridOptions } from 'ag-grid-community';
import { CommonModule } from '@angular/common';
import { SharedService } from 'src/app/services/shared.service';
import { Router } from '@angular/router';
import { LoaderComponent } from 'src/app/loader/loader.component';

@Component({
  selector: 'app-secrets-table',
  standalone: true,
  imports: [CommonModule,AgGridModule, LoaderComponent],
  templateUrl: './secrets-table.component.html',
  styleUrl: './secrets-table.component.scss'
})
export class SecretsTableComponent implements OnInit{
  paginationPageSize = 20;
  gridApi: any;
  gridOptions: GridOptions = {
    
    onGridReady: (params) => this.onGridReady(params),
  };
  columnDefs: ColDef[] = [
    {
      headerName: 'Name', field: 'name', sortable: true, filter: true, flex: 1,
      cellStyle: { cursor: 'pointer', textDecoration: 'underline', color: '#39f' },
      onCellClicked: (event: CellClickedEvent) =>
        this.gotoAction(event.data)
    },
    {
      headerName: 'Created At',
      field: 'createdAt',
      sortable: true,
      filter: false,
      flex: 1,
      sort:'desc',
      valueFormatter: (params: any) => this.formatDate(params.value)
    },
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

  onFilterTextBoxChanged() {
    this.gridApi.setGridOption(
      "quickFilterText",
      (document.getElementById("filter-text-box") as HTMLInputElement).value,
    );
  }
  gotoAction(value:any){
    this.router.navigate(['/create-secret'],{ queryParams: { id: value.name} })
  }
}
