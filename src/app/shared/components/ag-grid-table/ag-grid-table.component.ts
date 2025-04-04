import { Component, EventEmitter, Input, OnInit, Output, ViewEncapsulation } from '@angular/core';
import { ColDef, GridApi, GridOptions, GridReadyEvent } from 'ag-grid-community';
import { AgGridAngular, AgGridModule } from 'ag-grid-angular';
import { CommonModule } from '@angular/common';
import { LoaderComponent } from '../loader/loader.component';
import { SharedService } from '../../services/shared.service';
import { ActionCellRendererComponent } from '../action-cell-renderer/action-cell-renderer.component';

@Component({
  selector: 'app-ag-grid-table',
  standalone: true,
  imports: [CommonModule, AgGridModule, LoaderComponent],
  templateUrl: './ag-grid-table.component.html',
  styleUrls: ['./ag-grid-table.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class AgGridTableComponent implements OnInit {
  @Input() columnDefs: ColDef[] = [];
  @Input() rowData: any[] = [];
  tableTheme = 'ag-theme-alpine';
  tableData = [];
  paginationPageSize = 20;
  @Input() showButtons: boolean = false;
  @Output() goToProjects = new EventEmitter<boolean>();
  @Output() goToNewDeployModel = new EventEmitter<boolean>();
  @Output() rowClicked = new EventEmitter<boolean>();

  private gridApi!: GridApi;

  onGridReady(params: GridReadyEvent) {
    this.gridApi = params.api;
  }


  gridOptions: GridOptions = {
    rowHeight: 50,
    onGridReady: (params) => this.onGridReady(params),
  };


  constructor(private sharedService: SharedService) {
    this.tableTheme = this.sharedService.getCookie('theme');
  }

  ngOnInit(): void {
    this.sharedService.valueChange$.subscribe(value => {
      this.tableTheme = value;
    });

    this.gridOptions.components = {
      actionDropdownRenderer: ActionCellRendererComponent
    };
  }

  onFilterTextBoxChanged() {
    this.gridApi.setGridOption(
      "quickFilterText",
      (document.getElementById("filter-text-box") as HTMLInputElement).value,
    );
  }
  createProject() {
    this.goToProjects.emit(true);
  }
  newDeploy() {
    this.goToNewDeployModel.emit(true);
  }
  getSeletedRow(data:any){
    this.rowClicked.emit(data.data)
  }
}
