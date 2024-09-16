import { AfterViewInit, Component, OnDestroy, OnInit } from '@angular/core';
import {
  CardBodyComponent,
  CardComponent,
  CardFooterComponent,
  CardHeaderComponent,
  ColComponent,
  ProgressBarDirective,
  ProgressComponent,
  RowComponent
} from '@coreui/angular';
import { Chart, registerables } from 'chart.js';
import { WidgetsBrandComponent } from '../widgets/widgets-brand/widgets-brand.component';
import { DeploymentsService } from 'src/app/services/deployments.service';
import { SharedService } from '../../services/shared.service';
import { Subscription } from 'rxjs';
import { CommonModule } from '@angular/common';

Chart.register(...registerables);

@Component({
  templateUrl: 'dashboard.component.html',
  styleUrls: ['dashboard.component.scss'],
  standalone: true,
  imports: [
    CardComponent,
    CardBodyComponent,
    RowComponent,
    ColComponent,
    CardFooterComponent,
    ProgressBarDirective,
    ProgressComponent,
    WidgetsBrandComponent,
    CardHeaderComponent,
    CommonModule
  ],
  providers: [DeploymentsService]
})
export class DashboardComponent implements OnInit, OnDestroy, AfterViewInit {
  private chart: Chart | undefined;

  activeFilter: string = 'daily';
  filters = [
    { type: 'hour', value: 'hourly' },
    { type: 'day', value: 'daily' },
    { type: 'month', value: 'monthly' }
  ];

  private subscription: Subscription | undefined;
  usageCount: any;
  deploymentCount: number = 0;

  selectedEnv: string = '';
  public dataSets: Record<string, any> = {
    hour: this.createDataSet(),
    day: this.createDataSet(),
    month: this.createDataSet()
  };

  averageMemoryCost:number = 0;

  private createDataSet() {
    return {
      labels: [],
      datasets: [
        {
          label: 'Memory Cost',
          data: [],
          backgroundColor: 'rgb(34, 139, 34,)',
          borderColor: 'rgba(0, 100, 0, 0.5)',
          borderWidth: 1
        },
        {
          label: 'Storage Cost',
          data: [],
          backgroundColor: 'rgb(54, 162, 235)',
          borderColor: 'rgba(54, 162, 235, 1)',
          borderWidth: 1
        }
      ]
    };
  }

  constructor(private http: DeploymentsService, private sharedService: SharedService) {
    const storedValue = this.sharedService.getCookie('environment');
    if (storedValue) {
      const parsedValue = JSON.parse(storedValue);
      this.fetchCounts(parsedValue.id);
    }
  }

  ngOnInit(): void {
    this.subscription = this.sharedService.envValueChange$.subscribe((value: any) => {
      this.selectedEnv = value.id;
      this.fetchCounts(value.id);
      this.fetchData(this.activeFilter)
    });
  }

  ngAfterViewInit() {
    this.initializeChart();
  }

  ngOnDestroy(): void {
    if (this.chart) {
      this.chart.destroy();
    }
    this.subscription?.unsubscribe();
  }

  private initializeChart() {
    const ctx = (document.getElementById('stackedBarChart') as HTMLCanvasElement).getContext('2d');
    if (ctx) {
      this.chart = new Chart(ctx, {
        type: 'bar',
        data: this.dataSets[this.activeFilter],
        options: {
          responsive: true,
          scales: {
            x: { stacked: true },
            y: { stacked: true }
          }
        }
      });
    }
    this.fetchData('daily');
  }

  private fetchCounts(id: string): void {
    this.selectedEnv = id;
    this.http.getUsageCount(id).subscribe((res:any) => this.usageCount = res[0]);
    this.http.getDeployments(id).subscribe((res:any) => this.deploymentCount = res.data?.length);
  }

  onFilterChange(filter: any): void {
    this.activeFilter = filter.value;
    this.fetchData(filter.value);
  }

  private fetchData(filter: any): void {
    this.http.getUsageByFilter(this.selectedEnv, filter).subscribe((response:any) => {
      this.processData(response);
    });
  }

  private processData(response: any[]): void {
    const labels = response.map(item => this.formatLabel(item));
    const memoryCosts = response.map(item => parseFloat(item.memory_cost));
    const storageCosts = response.map(item => parseFloat(item.storage_cost));
    const cumulativeMemoryCost = memoryCosts.reduce((accumulator, currentValue) => accumulator + currentValue, 0);
    this.averageMemoryCost = parseFloat((cumulativeMemoryCost / response.length).toFixed(2))

    this.updateChartData({
      labels,
      datasets: [
        {
          label: 'Memory Cost',
          data: memoryCosts,
          backgroundColor: 'rgb(50, 205, 50)',
          borderColor: 'rgba(50, 205, 50, 1)',
          borderWidth: 1
        },
        {
          label: 'Storage Cost',
          data: storageCosts,
          backgroundColor: 'rgb(54, 162, 235)',
          borderColor: 'rgba(54, 162, 235, 1)',
          borderWidth: 1
        }
      ]
    });
  }

  private formatLabel(item: any): string {
    switch (this.activeFilter) {
      case 'hour':
        return new Date(item.hour).toLocaleTimeString();
      case 'day':
        return new Date(item.date).toLocaleDateString();
      case 'month':
        return new Date(item.month).toLocaleString('default', { month: 'long', year: 'numeric' });
      default:
        return '';
    }
  }

  public updateChartData(newData: any): void {
    if (this.chart) {
      this.chart.data = newData;
      this.chart.update();
    }
  }
}
