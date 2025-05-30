import { AfterViewInit, Component, ElementRef, ViewChild, HostListener, OnInit  } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule  } from '@angular/forms';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { ChartData, ChartOptions } from 'chart.js';
import {
  Chart,
  LineElement,
  LineController,
  CategoryScale,
  LinearScale,
  PointElement,
  Tooltip,
  Legend,
  Title
} from 'chart.js';

Chart.register(LineElement, LineController, CategoryScale, LinearScale, PointElement, Tooltip, Legend, Title);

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
export class DeploymentMetricsComponent implements AfterViewInit, OnInit {
  @ViewChild('cpuChartCanvas', { static: false }) chartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('ramChartCanvas', { static: false }) ramChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('storageChartCanvas', { static: false }) storageChartRef!: ElementRef<HTMLCanvasElement>;

  cpuChart!: Chart;
  ramChart!: Chart;
  storageChart!: Chart;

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

ramUsageData = [
  { _id: "2025-05-22T05:00:00.000Z", ramAverage: 0.4 },
  { _id: "2025-05-22T05:03:00.000Z", ramAverage: 0.5 },
  { _id: "2025-05-22T05:06:00.000Z", ramAverage: 0.6 },
  { _id: "2025-05-22T05:09:00.000Z", ramAverage: 0.65 },
  { _id: "2025-05-22T05:12:00.000Z", ramAverage: 0.7 },
  { _id: "2025-05-22T05:15:00.000Z", ramAverage: 0.75 },
  { _id: "2025-05-22T05:18:00.000Z", ramAverage: 0.8 }
];

storageUsageData = [
  { _id: "2025-05-22T05:00:00.000Z", storageAverage: 20 },
  { _id: "2025-05-22T05:03:00.000Z", storageAverage: 22 },
  { _id: "2025-05-22T05:06:00.000Z", storageAverage: 24 },
  { _id: "2025-05-22T05:09:00.000Z", storageAverage: 28 },
  { _id: "2025-05-22T05:12:00.000Z", storageAverage: 30 },
  { _id: "2025-05-22T05:15:00.000Z", storageAverage: 32 },
  { _id: "2025-05-22T05:18:00.000Z", storageAverage: 35 }
];
  dropdownOpen: boolean = false;
  selectedOptions: string[] = [];

  constructor(private eRef: ElementRef, private fb: FormBuilder) {}

ngAfterViewInit() {
  this.renderCpuChart();
  this.renderRamChart();
  this.renderStorageChart();
}


renderCpuChart(): void {
  const labels = this.cpuUsageData.map(item =>
    new Date(item._id).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  );
  const data = this.cpuUsageData.map(item => item.cpuAverage);

  this.cpuChart = new Chart(this.chartRef.nativeElement, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{
        label: 'CPU Usage',
        data: data,
        borderColor: 'rgba(54, 162, 235, 1)',
        backgroundColor: 'rgba(54, 162, 235, 0.2)',
        fill: true,
        tension: 0.4,
        pointBackgroundColor: '#1e88e5'
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { display: true },
        tooltip: { enabled: true },
        title: {
          display: true,
          text: 'CPU Usage Over Time'
        }
      },
      scales: {
        x: {
          title: { display: true, text: 'Time' }
        },
        y: {
          title: { display: true, text: 'CPU (Cores)' },
          beginAtZero: true
        }
      }
    }
  });
}

renderRamChart(): void {
  const labels = this.ramUsageData.map(item =>
    new Date(item._id).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  );
  const data = this.ramUsageData.map(item => item.ramAverage);

  this.ramChart = new Chart(this.ramChartRef.nativeElement, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{
        label: 'RAM Usage (GB)',
        data: data,
        borderColor: 'rgba(75, 192, 192, 1)',
        backgroundColor: 'rgba(75, 192, 192, 0.2)',
        fill: true,
        tension: 0.4
      }]
    },
    options: {
      responsive: true,
      plugins: {
        title: { display: true, text: 'RAM Usage Over Time' }
      },
      scales: {
        x: { title: { display: true, text: 'Time' }},
        y: { title: { display: true, text: 'RAM (GB)' },
              min: 0,
              max: 1,
              ticks: {
                  stepSize: 0.1
                  }, beginAtZero: true }
              }
    }
  });
}

renderStorageChart(): void {
  const labels = this.storageUsageData.map(item =>
    new Date(item._id).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  );
  const data = this.storageUsageData.map(item => item.storageAverage);

  this.storageChart = new Chart(this.storageChartRef.nativeElement, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{
        label: 'Storage Usage (GB)',
        data: data,
        borderColor: 'rgb(240, 157, 48)',
        backgroundColor: 'rgba(250, 127, 66, 0.2)',
        fill: true,
        tension: 0.4
      }]
    },
    options: {
      responsive: true,
      plugins: {
        title: { display: true, text: 'Storage Usage Over Time' }
      },
      scales: {
        x: { title: { display: true, text: 'Time' }},
        y: { title: { display: true, text: 'Storage (GB)' }, beginAtZero: true }
      }
    }
  });
}

  ngOnInit() {
  this.filterForm = this.fb.group({
    options: [this.availableOptions],      
    searchText: [''],      
    time: [''] ,
    duration: ['15m'] ,      
    fromTimestamp: [''],
    toTimestamp: [''],
  });
}

isSelected(option: string): boolean {
  return this.filterForm.get('options')?.value.includes(option);
}

onFilter(): void {
  console.log('Filter values:', this.filterForm.value);
}

onRefresh(): void {
}

@HostListener('document:click', ['$event'])
onClickOutside(event: MouseEvent): void {
  if (!this.eRef.nativeElement.contains(event.target)) {
    this.dropdownOpen = false;
  }
}

toggleDropdown() {
  this.dropdownOpen = !this.dropdownOpen;
}

onOptionChange(event: any) {
  const value = event.target.value;
  if (event.target.checked) {
    this.selectedOptions.push(value);
  } else {
    this.selectedOptions = this.selectedOptions.filter((opt : string) => opt !== value);
  }
}
}
