import { CommonModule } from '@angular/common';
import { Component, Input, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AgGridModule } from 'ag-grid-angular';
import { CellClickedEvent, ColDef, GridOptions } from 'ag-grid-community';
import { LoaderComponent } from 'src/app/loader/loader.component';
import { SharedService } from 'src/app/services/shared.service';

@Component({
  selector: 'app-config-table',
  standalone: true,
  imports: [AgGridModule, CommonModule, LoaderComponent],
  templateUrl: './config-table.component.html',
  styleUrl: './config-table.component.scss'
})
export class ConfigTableComponent implements OnInit {
  paginationPageSize = 20;
  gridApi: any;
  gridOptions: GridOptions = {
    onGridReady: (params) => this.onGridReady(params),
  };
  tableTheme = 'ag-theme-alpine';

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
      sort: 'desc',
      valueFormatter: (params: any) => this.formatDate(params.value)
    },

  ];

  @Input() rowData: any;

  constructor(private sharedService: SharedService, private router: Router) {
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

  gotoAction(value:any){
    this.router.navigate(['/create-config'],{ queryParams: { id: value.name} })
  }
}
