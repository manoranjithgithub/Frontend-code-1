import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  AccordionButtonDirective,
  AccordionComponent,
  AccordionItemComponent,
  TemplateIdDirective,
  CalloutComponent
} from '@coreui/angular';

@Component({
  selector: 'app-project-preference',
  standalone: true,
  imports: [ RouterModule ,   AccordionButtonDirective, AccordionComponent, AccordionItemComponent, TemplateIdDirective, CalloutComponent
, CommonModule, FormsModule],
  templateUrl: './project-preference.component.html',
  styleUrl: './project-preference.component.scss'
})
export class ProjectPreferenceComponent {
  isEditMode = false;

  projectName = 'CoreCredit';
  projectId = '5749-fediirowi-3827-dddkdko';
  description = `Deploying the latest version of the web application to the production environment. This release includes performance optimizations, bug fixes, and updated UI components.`;

  isEditModeUsage = false;

  usageValues: { [key: string]: string } = {
    memoryUsage: '0.00',
    cpuUsageCurrent: '0.00',
    networkEgressCurrent: '0.00',
    volumeUsageCurrent: '0.00',
    cpuUsageEstimated: '0.00',
    volumeUsageEstimated: '0.00',
    networkEgressEstimated: '0.00',
    storageUsageEstimated: '0.00',
  };

  userList = [
    { name: 'Preetham Jain', email: 'pjain@domain.com' },
    { name: 'Ed. Peeter', email: 'peeter.ed@domain.com' },
    { name: 'Jonathan Ford', email: 'ford.j@domain.com' }
  ];
  
  // Define labels and keys for fields
  currentUsageFields = [
    { label: 'Memory usage', key: 'memoryUsage' },
    { label: 'CPU usage', key: 'cpuUsageCurrent' },
    { label: 'Network usage (Egress)', key: 'networkEgressCurrent' },
    { label: 'Volume usage', key: 'volumeUsageCurrent' },
  ];

  estimatedUsageFields = [
    { label: 'CPU usage', key: 'cpuUsageEstimated' },
    { label: 'Volume usage', key: 'volumeUsageEstimated' },
    { label: 'Network usage (Egress)', key: 'networkEgressEstimated' },
    { label: 'Storage usage', key: 'storageUsageEstimated' },
  ];

  integrations = [
    {
      name: 'GitHub',
      logo: 'https://cdn-icons-png.flaticon.com/512/25/25231.png',
      status: 'connected',
      selected: false
    },
    {
      name: 'GitLAB',
      logo: 'https://cdn-icons-png.flaticon.com/512/5968/5968853.png',
      status: 'connected',
      selected: false
    }
  ];
    
  saveUsageChanges() {
    this.isEditModeUsage = false;
    // You can also call an API here to persist changes
    console.log('Saved usage values:', this.usageValues);
  }

  saveChanges() {
    this.isEditMode = false;
  }
}