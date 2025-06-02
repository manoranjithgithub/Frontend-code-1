import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CardBodyComponent, CardComponent, CardGroupComponent } from '@coreui/angular';
import { FormBuilder, FormGroup, ReactiveFormsModule  } from '@angular/forms';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { HighlightPipe } from '../../../shared/pipes/highlight.pipe';

@Component({
  selector: 'app-deployment-observability',
  standalone: true,
  imports: [CommonModule, CardGroupComponent, CardComponent, CardBodyComponent, ReactiveFormsModule,
    MatSelectModule,
    MatFormFieldModule,
    MatCheckboxModule,HighlightPipe,
  ],
  templateUrl: './deployment-observability.component.html',
  styleUrl: './deployment-observability.component.scss'
})
export class DeploymentObservabilityComponent implements OnInit {
  isLightMode: boolean = false;
  parsedLogs: { timestamp: string; message: string }[] = [];
  filteredLogs: any[] = [];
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


  deploymentLogs: any ={
    "status": "Success",
    "message": "Logs fetched successfully",
    "data": [
        "2025-05-21T09:55:46.099516599+00:00 npm warn config production Use `--omit=dev` instead.",
        "2025-05-21T09:55:47.697254018+00:00 ",
        "2025-05-21T09:55:47.697298124+00:00 > sample-node@1.0.0 start",
        "2025-05-21T09:55:47.697302390+00:00 > node app.js",
        "2025-05-21T09:55:47.697304734+00:00 ",
        "2025-05-21T09:55:55.899927273+00:00 System 3005 App server running.",
        "2025-05-21T09:56:57.630847266+00:00 npm error path /app",
        "2025-05-21T09:56:57.630893316+00:00 npm error command failed",
        "2025-05-21T09:56:57.631064422+00:00 npm error signal SIGTERM",
        "2025-05-21T09:56:57.631074828+00:00 npm error command sh -c node app.js",
        "2025-05-21T09:56:57.730980331+00:00 npm error A complete log of this run can be found in: /root/.npm/_logs/2025-05-21T09_55_44_099Z-debug-0.log",
        "2025-05-21T09:57:06.645124892+00:00 npm warn config production Use `--omit=dev` instead.",
        "2025-05-21T09:57:08.347123867+00:00 ",
        "2025-05-21T09:57:08.347177707+00:00 > sample-node@1.0.0 start",
        "2025-05-21T09:57:08.347181673+00:00 > node app.js",
        "2025-05-21T09:57:08.347183897+00:00 ",
        "2025-05-21T09:57:16.345938178+00:00 System 3005 App server running.",
        "2025-05-21T09:58:27.744523470+00:00 npm error path /app",
        "2025-05-21T09:58:27.744611733+00:00 npm error command failed",
        "2025-05-21T09:58:27.744656891+00:00 npm error signal SIGTERM",
        "2025-05-21T09:58:27.744691824+00:00 npm error command sh -c node app.js",
        "2025-05-21T09:58:27.897252883+00:00 npm error A complete log of this run can be found in: /root/.npm/_logs/2025-05-21T09_57_04_845Z-debug-0.log",
        "2025-05-21T09:58:36.798489250+00:00 npm warn config production Use `--omit=dev` instead.",
        "2025-05-21T09:58:38.512756458+00:00 ",
        "2025-05-21T09:58:38.512808396+00:00 > sample-node@1.0.0 start",
        "2025-05-21T09:58:38.512814195+00:00 > node app.js",
        "2025-05-21T09:58:38.512816759+00:00 ",
        "2025-05-21T09:58:47.310382360+00:00 System 3005 App server running.",
        "2025-05-21T09:59:57.598053943+00:00 npm error path /app",
        "2025-05-21T09:59:57.598685073+00:00 npm error command failed",
        "2025-05-21T09:59:57.598747998+00:00 npm error signal SIGTERM",
        "2025-05-21T09:59:57.598758263+00:00 npm error command sh -c node app.js",
        "2025-05-21T09:59:57.698671628+00:00 npm error A complete log of this run can be found in: /root/.npm/_logs/2025-05-21T09_58_34_797Z-debug-0.log",
        "2025-05-21T10:00:09.298780015+00:00 npm warn config production Use `--omit=dev` instead.",
        "2025-05-21T10:00:11.099340414+00:00 ",
    ]
  }
  isAutoRefresh: boolean = false;

  constructor(private fb: FormBuilder) {}

  ngOnInit() {
    this.parsedLogs = this.deploymentLogs.data.map((log: string) => {
      const [timestamp, ...messageParts] = log.split(' ');
      return { timestamp, message: messageParts.join(' ') };
    });

    this.filteredLogs = [...this.parsedLogs];
    this.filterForm = this.fb.group({
      options: [[]],         
      searchText: [''],      
      time: [''] ,
      duration: ['15m'] ,         
      fromTimestamp: [''],
  toTimestamp: [''],
    });

    this.filterForm.get('searchText')?.valueChanges.subscribe(search => {
      const keyword = (search || '').toLowerCase();
      this.filteredLogs = this.parsedLogs.filter(log =>
        log.message.toLowerCase().includes(keyword)
      );
    }
    );
  }
  

  toggleMode(event: Event) {
    this.isLightMode = !this.isLightMode;
  }

  onFilter(): void {
    console.log('Filter values:', this.filterForm.value);
  }

  onRefresh(): void {
  }

  toggleAutoRefresh(event: Event) {
    this.isAutoRefresh = !this.isAutoRefresh;
  }
}
