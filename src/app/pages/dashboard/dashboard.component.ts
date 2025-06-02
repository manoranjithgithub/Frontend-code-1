import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';

import { DashboardsService } from './dashboard.service';
import { SummaryCardComponent } from './summary-card/summary-card.component';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { UtilizationChartComponent } from './utilization-chart/utilization-chart.component';
import Litepicker from 'litepicker';
import { CommonModule } from '@angular/common';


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
    { value: '$12,750', label: 'Spent cost', change: -3.4, description: 'from last 7 days' },
    { value: '$5,600', label: 'Estimated cost', change: 3.4, description: 'from last 7 days' },
    { value: 234, label: 'Active deployments', change: -6.2, description: 'from last 7 days' },
    { value: 22, label: 'Failed deployments', change: -9.5, description: 'from last 7 days' },
  ];
  form!: FormGroup;

  utilizationData = [
    {
      title: 'CPU',
      subtitle: 'Compute Provisioned vs. Quota',
      value: 23.72,
      rawValue: '1056'
    },
    {
      title: 'Memory',
      subtitle: 'Memory Provisioned vs. Quota',
      value: 65,
      rawValue: '3200'
    },
    {
      title: 'Storage',
      subtitle: 'Storage Provisioned vs. Quota',
      value: 92,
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
  constructor(private fb: FormBuilder) {

  }

  ngOnInit(): void {
    console.log('this.form.value');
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
}
