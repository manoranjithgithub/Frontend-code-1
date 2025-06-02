import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { AgGridTableComponent } from '../../shared/components/ag-grid-table/ag-grid-table.component';
import { PricingsService } from './pricing.service';
import { CellClickedEvent, ColDef } from 'ag-grid-community';
declare const Cashfree: any;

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
      field: 'invoiceNumber', headerName: 'Invoice Number', minWidth: 250, tooltipField: 'invoiceNumber',
      cellStyle: { 'white-space': 'nowrap', 'overflow': 'hidden !important', 'text-overflow': 'ellipsis' },
    },
    {
      field: 'amount', headerName: 'Amount', width: 120,
      valueFormatter: params =>
        new Intl.NumberFormat('en-US', {
          style: 'currency',
          currency: params.data.currency || 'USD',
          minimumFractionDigits: 2,
        }).format(params.value),
    },
    {
      field: 'invoiceAmount', headerName: 'Invoice Amount', width: 150,
      valueFormatter: params =>
        new Intl.NumberFormat('en-US', {
          style: 'currency',
          currency: params.data.currency || 'USD',
          minimumFractionDigits: 2,
        }).format(params.value)
    },
    {
      field: 'creditApplied', headerName: 'Credit Applied', width: 150,
      valueFormatter: params =>
        new Intl.NumberFormat('en-US', {
          style: 'currency',
          currency: params.data.currency || 'USD',
          minimumFractionDigits: 2,
        }).format(params.value),
    },
    // { field: 'currency', headerName: 'Currency' },
    {
      field: 'status',
      headerName: 'Status',
      width: 120,
      cellRenderer: (params: any) => {
        const wrapper = document.createElement('div');
        wrapper.style.textAlign = 'center';
        wrapper.style.color = '#659711';
        wrapper.style.textTransform = 'capitalize';

        if (params.value === 'unpaid') {
          const link = document.createElement('a');
          link.className = 'pay-now-link';
          link.textContent = 'Pay now';
          link.style.textDecoration = 'underline';
          link.style.color = '#F60';
          link.style.cursor = 'pointer';

          wrapper.appendChild(link);
        } else {
          wrapper.textContent = params.value;
        }

        return wrapper;
      },
      onCellClicked: (event: CellClickedEvent) => {
        if (
          event.colDef.field === 'status' &&
          event.value === 'unpaid'
        ) {
          this.openPayNow(event.data);
        }
      }
    },

    {
      field: 'issueDate', headerName: 'Issue Date', width: 120,
      valueFormatter: params => new Date(params.value).toLocaleDateString()
    },
    {
      field: 'dueDate', headerName: 'Due Date',
      width: 100, valueFormatter: params => new Date(params.value).toLocaleDateString()
    },
    { field: 'createdAt', headerName: 'Created At', valueFormatter: params => new Date(params.value).toLocaleString() },
    { field: 'updatedAt', headerName: 'Updated At', valueFormatter: params => new Date(params.value).toLocaleString() },
  ];
  cashfree: any;

  constructor(private http: PricingsService) { }

  ngOnInit(): void {
    this.getInvoiceList()
    this.cashfree = Cashfree({ mode: 'sandbox' });
  }

  goToNewDeployModel(data: any) {
    console.log('Navigating to new deployment modal with data:', data);
  }

  openPayNow(data: any) {
    this.http.paynow(data.invoiceNumber).subscribe({
      next: (data: any) => {
        const sessionId = data.order.payment_session_id;

        const checkoutOptions = {
          paymentSessionId: sessionId,
          redirectTarget: '_modal',
        };
        this.cashfree.checkout(checkoutOptions).subscribe((res:any) =>{
          console.log(res)
        })

      }

    });
  }
  getInvoiceList() {
    const userId = '53a8dfad-c00d-4a7e-a1e5-48d9dd376c50';

    if (userId) {
      this.http.getInvoiceList(userId).subscribe({
        next: (data: any) => {
          if (data.status.toLowerCase() === 'success') {
            this.tableData = data.data || [];
          }
        },
        error: (error) => {
          console.error('Error fetching invoice data:', error);
          // Handle the error as needed
        }
      });
    }
  }
}
