import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { AgGridTableComponent } from '../../shared/components/ag-grid-table/ag-grid-table.component';
import { PricingsService } from './pricing.service';
import { ColDef } from 'ag-grid-community';

@Component({
  selector: 'app-invoice',
  standalone: true,
  imports: [CommonModule, AgGridTableComponent],
  templateUrl: './invoice.component.html',
  styleUrl: './invoice.component.scss',
  providers: [PricingsService]
})
export class InvoiceComponent implements OnInit {

  tableData: any[] = [];
  columnDefs: ColDef[] = [
    {
      headerName: 'Name', field: 'name', sortable: true, filter: true, flex: 1, width: 100,

    },
    {
      headerName: 'Status', field: 'status', sortable: true, filter: true, flex: 1, width: 100
    },
    {
      headerName: 'Created At', field: 'createdAt', sortable: true, filter: true, flex: 1, width: 150
    },
    {
      headerName: 'Actions', field: 'actions', cellRenderer: 'actionCellRenderer', flex: 1, width: 150
    }



  ];
  constructor(private http: PricingsService) { }

  ngOnInit(): void {
    const userId = localStorage.getItem('userId');
    if (userId) {
      this.http.getInvoiceList(userId).subscribe({
        next: (data) => {
          console.log('Invoice data:', data);
          // Handle the invoice data as needed
        },
        error: (error) => {
          console.error('Error fetching invoice data:', error);
          // Handle the error as needed
        }
      });
    }

  }
  goToNewDeployModel(data: any) {
    console.log('Navigating to new deployment modal with data:', data);
  }
}
