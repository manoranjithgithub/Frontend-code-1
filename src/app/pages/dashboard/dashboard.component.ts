import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';

import { DashboardsService } from './dashboard.service';
import { SummaryCardComponent } from './summary-card/summary-card.component';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { UtilizationChartComponent } from './utilization-chart/utilization-chart.component';
import Litepicker from 'litepicker';
import { CommonModule } from '@angular/common';
import { SharedService } from '../../shared/services/shared.service';
import { Router } from '@angular/router';


@Component({
  templateUrl: 'dashboard.component.html',
  styleUrls: ['dashboard.component.scss'],
  standalone: true,
  imports: [
    CommonModule, SummaryCardComponent, ReactiveFormsModule,
    UtilizationChartComponent
  ],
  providers: [DashboardsService]
})

export class DashboardComponent implements OnInit, AfterViewInit {

  @ViewChild('dateRangeInput', { static: true }) inputRef!: ElementRef;
  selectedRange: { start: string; end: string } | null = null;
  private picker!: Litepicker;

  cards = [
    { value: 0, label: 'Spent cost', change: -3.4, description: 'from last 7 days' },
    { value: '$5,600', label: 'Estimated cost', change: 3.4, description: 'from last 7 days' },
    { value: 0, label: 'Active deployments', change: -6.2, description: 'from last 7 days' },
    { value: 0, label: 'Failed deployments', change: -9.5, description: 'from last 7 days' },
  ];
  form!: FormGroup;

  utilizationData = [
    {
      title: 'CPU',
      subtitle: 'Compute Provisioned vs. Quota',
      value: 0,
      rawValue: '1056'
    },
    {
      title: 'Memory',
      subtitle: 'Memory Provisioned vs. Quota',
      value: 0,
      rawValue: '3200'
    },
    {
      title: 'Storage',
      subtitle: 'Storage Provisioned vs. Quota',
      value: 0,
      rawValue: '5800'
    }
  ];
  endpoints = [
    {
      status: 'Active',
      name: 'Endpoint name 1',
      url: '#',
      urlText: 'sample hyper link is here'
    },
    {
      status: 'Active',
      name: 'Endpoint name 2',
      url: '#',
      urlText: 'sample hyper link is here'
    },
    {
      status: 'Active',
      name: 'Endpoint name 3',
      url: '#',
      urlText: 'sample hyper link is here'
    }
  ];
  constructor(private fb: FormBuilder, private http: DashboardsService, private sharedService: SharedService,
    private router: Router
  ) {

  }

  ngOnInit(): void {
    const now = new Date();
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(now.getDate() - 7);

    const req = {
      fromTimestamp: sevenDaysAgo.toISOString(),
      toTimestamp: now.toISOString(),
      userId: localStorage.getItem('userId')
    };
    this.http.getUsageCost(req).subscribe((res: any) => {
      if (res.status.toLowerCase() === 'success') {
        const totalCostSum = res.data.reduce((acc: any, item: any) => acc + item.totalCost, 0);
        this.cards[0].value = totalCostSum.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
      }
    })
    const environment = this.sharedService.getCookie('environment');
    if (environment) {
      const envID = JSON.parse(environment).id;
      this.http.getDeploymentStatus(envID).subscribe((res: any) => {
        if (res.status.toLowerCase() === 'success') {
          this.cards[2].value = res.data.toalActiveWorkloads;
          this.cards[3].value = res.data.totalFailedWorkloads;
        }
      });
    }
    this.http.getDeploymentUtilization('c0bc6616-b8a2-42b6-86fb-e3f834545eb9').subscribe((res: any) => {
      console.log(res);
      this.utilizationData.forEach(item => {
        switch (item.title) {
          case 'CPU':
            item.value = res.data.cpu_percentage;
            item.rawValue = res.data.cpu_avg.toString();
            break;
          case 'Memory':
            item.value = res.data.memory_percentage;
            item.rawValue = res.data.ram_avg.toString();
            break;
          case 'Storage':
            item.value = res.data.storage_percentage;
            item.rawValue = res.data.storage_avg.toString();
            break;
        }
      });
    });
  }

  ngAfterViewInit(): void {
    this.picker = new Litepicker({
      element: this.inputRef.nativeElement,
      singleMode: false,
      format: 'YYYY-MM-DD',
      autoApply: true,
      setup: (picker) => {
        picker.on('selected', (startDate, endDate) => {
          this.selectedRange = {
            start: startDate.format('YYYY-MM-DD'),
            end: endDate.format('YYYY-MM-DD'),
          };
        });
      }
    });
  }

  openPicker() {
    this.picker?.show();
  }
  gotoNetworkSection() {
    this.router.navigate(
      ['/deployment/deployment-details'],
      {
        queryParams: {
          id: '18a35ad7-db97-4dce-91f9-a0adac02c545'
        },
        fragment: 'network-section'
      }
    );
  }
}
