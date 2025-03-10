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
import { Chart, ChartOptions, registerables } from 'chart.js';
import { WidgetsBrandComponent } from '../../shared/components/widgets/widgets-brand/widgets-brand.component';
import { DeploymentsService } from '../../shared/services/deployments.service';
import { SharedService } from '../../shared/services/shared.service';
import { Subscription } from 'rxjs';
import { CommonModule } from '@angular/common';
import { LoaderComponent } from '../../shared/components/loader/loader.component';
import { CasdoorService } from '../../core/services/casdoor.service';
import { ActivatedRoute, Router } from '@angular/router';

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
    CommonModule,
    LoaderComponent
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
  cumulativeMemoryCost: number = 0;
  cumulativeStorageCost: number = 0;

  selectedEnv: string = '';
  public dataSets: Record<string, any> = {
    hour: this.createDataSet(),
    day: this.createDataSet(),
    month: this.createDataSet()
  };

  averageTotalCost: number = 0;

  private createDataSet() {
    return {
      labels: [],
      datasets: [
        {
          label: 'Memory Cost',
          data: [],
          backgroundColor: '#EA7131',
          borderColor: '#007844',
          borderWidth: 1
        },
        {
          label: 'Storage Cost',
          data: [],
          backgroundColor: 'rgb(234, 104, 35)',
          borderColor: 'rgb(229, 124, 37)',
          borderWidth: 1
        }
      ]
    };
  }

  constructor(private http: DeploymentsService, private sharedService: SharedService,
    private casdoorService: CasdoorService, private route: ActivatedRoute, private router:Router
  ) {
    const storedValue = this.sharedService.getCookie('environment');
    if (storedValue && storedValue !== "undefined") {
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
    this.initializeDonutChart();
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
    this.http.getUsageCount(id).subscribe((res: any) => this.usageCount = res[0]);
    this.http.getDeployments(id).subscribe((res: any) => this.deploymentCount = res.data?.length);
  }

  onFilterChange(filter: any): void {
    this.activeFilter = filter.value;
    this.fetchData(filter.value);
  }

  private fetchData(filter: any): void {
    this.http.getUsageByFilter(this.selectedEnv, filter).subscribe((response: any) => {
      this.processData(response);
    });
  }

  private processData(response: any[]): void {
    const sortedResponse = [...response].sort((a, b) => {
      const aValue = this.formatValue(a);
      const bValue = this.formatValue(b);
      return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
    });
    const labels = sortedResponse.map(this.formatLabel.bind(this));

    const memoryCosts = sortedResponse.map(item => parseFloat(item.memory_cost));
    const storageCosts = sortedResponse.map(item => parseFloat(item.storage_cost));
    const totalCost = sortedResponse.map(item => parseFloat(item.total_cost));
    this.cumulativeMemoryCost = memoryCosts.reduce((sum, cost) => sum + cost, 0);
    this.cumulativeStorageCost = storageCosts.reduce((sum, cost) => sum + cost, 0);
    const cumulativeTotalCost = totalCost.reduce((sum, cost) => sum + cost, 0);

    const responseCount = response.length;
    this.averageTotalCost = parseFloat((cumulativeTotalCost / responseCount).toFixed(2));


    this.updateChartData({
      labels,
      datasets: [
        {
          label: 'Memory Cost',
          data: memoryCosts,
          backgroundColor: '#EA7131',
          borderColor: '#EA7131',
          borderWidth: 1,
        },
        {
          label: 'Storage Cost',
          data: storageCosts,
          backgroundColor: '#FFDAB9',
          borderColor: '#FFDAB9',
          borderWidth: 1,
        },
      ],
    });
  }

  private formatLabel(item: any): string {
    const date = this.getDate(item);
    switch (this.activeFilter) {
      case 'hourly':
        return date.toLocaleTimeString('default', { month: 'short', day: 'numeric', hour: '2-digit' });
      case 'daily':
        return date.toLocaleDateString('default', { month: 'short', day: 'numeric' });
      case 'monthly':
        return date.toLocaleString('default', { month: 'short', year: 'numeric' });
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
  private formatValue(item: any): number {
    const date = this.getDate(item);
    return date.getTime();
  }

  private getDate(item: any): Date {
    if (this.activeFilter === 'hourly' && item.hour) {
      return new Date(item.hour);
    } else if (this.activeFilter === 'daily' && item.date) {
      return new Date(item.date);
    } else if (this.activeFilter === 'monthly' && item.month) {
      return new Date(item.month);
    }
    return new Date(); // default to now
  }
  private initializeDonutChart() {
    const canvas = document.getElementById('donutChart') as HTMLCanvasElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Gradient for the border
    const gradient = ctx.createLinearGradient(0, 0, 0, 300);
    gradient.addColorStop(0, '#ff9e6a'); // Light blue
    gradient.addColorStop(1, '#EA7131'); // Darker blue

    // Custom plugin to display text in the center
    const centerTextPlugin = {
      id: 'centerText',
      afterDraw: (chart: Chart) => {
        const { width, height, ctx } = chart;
        ctx.save();
        ctx.font = 'bold 20px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#666';

        const text = `$${this.cumulativeMemoryCost.toLocaleString()}`;
        ctx.fillText(text, width / 2, height / 2);

        ctx.restore();
      }
    };

    new Chart(ctx, {
      type: 'doughnut' as const,
      data: {
        labels: ['Used Memory Cost', 'Remaining'],
        datasets: [{
          data: [this.cumulativeMemoryCost, 100 - this.cumulativeMemoryCost], // Example values
          backgroundColor: [gradient, '#E5E5E5'], // Gradient + Light Gray
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '90%' as const, // Defines the size of the inner cutout
        plugins: {
          legend: { display: false }, // Hide legend
          tooltip: { enabled: false } // Disable tooltips
        }
      } as ChartOptions<'doughnut'>,
      plugins: [centerTextPlugin]
    });
  }
  goToNewDeployModel() {
    this.router.navigate(['/create-deployment'])
  }
}
