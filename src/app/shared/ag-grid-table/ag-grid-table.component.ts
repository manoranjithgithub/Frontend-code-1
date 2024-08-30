import { Component, Input } from '@angular/core';
import { ColDef, GridApi, GridOptions, GridReadyEvent } from 'ag-grid-community';
import { AgGridAngular, AgGridModule } from 'ag-grid-angular';
import { CommonModule } from '@angular/common';
import { LoaderComponent } from 'src/app/loader/loader.component';
import { SharedService } from 'src/app/services/shared.service';

@Component({
  selector: 'app-ag-grid-table',
  standalone: true,
  imports: [CommonModule,AgGridModule, LoaderComponent],
  templateUrl: './ag-grid-table.component.html',
  styleUrls: ['./ag-grid-table.component.scss']
})
export class AgGridTableComponent {
  @Input() columnDefs: ColDef[] = [];
  @Input() rowData: any[] = [];
  tableTheme = 'ag-theme-alpine';
  tableData =[];
  paginationPageSize = 20;

  private gridApi!: GridApi;

  onGridReady(params: GridReadyEvent) {
    this.gridApi = params.api;
  }

  gridOptions: GridOptions = {
    
    onGridReady: (params) => this.onGridReady(params),
  };

  constructor(private sharedService:SharedService){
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
}
