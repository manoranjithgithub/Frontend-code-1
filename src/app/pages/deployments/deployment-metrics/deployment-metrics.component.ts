import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule  } from '@angular/forms';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { ChartData, ChartOptions } from 'chart.js';

@Component({
  selector: 'app-deployment-metrics',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule,
      MatSelectModule,
      MatFormFieldModule,
      MatCheckboxModule ],
  templateUrl: './deployment-metrics.component.html',
  styleUrl: './deployment-metrics.component.scss'
})
export class DeploymentMetricsComponent {

  filterForm!: FormGroup;
  availableOptions = ['sample-node1-575d4b7f66-fn8n3', 'sample-node1-575d4b7f66-fn8n2', 'sample-node1-575d4b7f66-fn8n4'];
  durations = [
    { label: 'Last 15 mins', value: '15m' },
    { label: 'Last 30 mins', value: '30m' },
    { label: 'Last 1 hour', value: '1h' },
    { label: 'Past 1 day', value: '1d' },
    { label: 'Past 7 days', value: '7d' },
    { label: 'Custom', value: 'custom' }
  ];

  // cpu-data.ts
 cpuUsageData = [
  { _id: "2025-05-22T05:00:00.000Z", cpuAverage: 0.01 },
  { _id: "2025-05-22T05:03:00.000Z", cpuAverage: 0.02 },
  { _id: "2025-05-22T05:06:00.000Z", cpuAverage: 0.5 },
  { _id: "2025-05-22T05:09:00.000Z", cpuAverage: 0.6 },
  { _id: "2025-05-22T05:12:00.000Z", cpuAverage: 0.7 },
  { _id: "2025-05-22T05:15:00.000Z", cpuAverage: 0.7 },
  { _id: "2025-05-22T05:18:00.000Z", cpuAverage: 0.9 }
];

cpuChartData: ChartData<'line'> = {
  labels: [],
  datasets: []
};

cpuChartOptions: ChartOptions<'line'> = {
  responsive: true,
  scales: {
    x: {
      title: { display: true, text: 'Time' }
    },
    y: {
      title: { display: true, text: 'CPU (Cores)' },
      beginAtZero: true
    }
  }
};

  constructor(private fb: FormBuilder) {}

  ngOnInit() {
  this.filterForm = this.fb.group({
    options: [[]],         // multi-select
    searchText: [''],      // search input
    time: [''] ,
    duration: ['15m'] ,         // time input
    fromTimestamp: [''],
toTimestamp: [''],
  });

  //this.prepareChartData();
}

onFilter(): void {
  console.log('Filter values:', this.filterForm.value);
  // Perform filtering logic here
}

onRefresh(): void {
}

prepareChartData(): void {
  this.cpuChartData = {
    labels: this.cpuUsageData.map(item =>
      new Date(item._id).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    ),
    datasets: [
      {
        label: 'CPU Usage',
        data: this.cpuUsageData.map(item => item.cpuAverage),
        fill: true,
        borderColor: 'rgba(54, 162, 235, 1)',
        backgroundColor: 'rgba(54, 162, 235, 0.2)',
        tension: 0.4
      }
    ]
  };
}

}
