import { CommonModule } from '@angular/common';
import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { CardBodyComponent, CardComponent, CardGroupComponent, NavComponent, NavItemComponent, NavLinkDirective, TabContentComponent, TabContentRefDirective, TabPaneComponent } from '@coreui/angular';
import { DeploymentConfigMapsComponent } from '../deployment-config-maps/deployment-config-maps.component';
import { DeploymentReleasesComponent } from '../deployment-releases/deployment-releases.component';
import { DeploymentSecretsComponent } from '../deployment-secrets/deployment-secrets.component';
import { DeploymentSettingsComponent } from '../deployment-settings/deployment-settings.component';
import { EnvironmentVariablesComponent } from '../environment-variables/environment-variables.component';
import { Router } from '@angular/router';
@Component({
  selector: 'app-deployment-details',
  standalone: true,
  imports: [CardGroupComponent, CardComponent, CardBodyComponent, CommonModule,
    NavComponent, NavItemComponent, NavLinkDirective,
    TabContentRefDirective, TabContentComponent, TabPaneComponent,
    DeploymentReleasesComponent, DeploymentSettingsComponent,
    DeploymentSecretsComponent, DeploymentConfigMapsComponent, EnvironmentVariablesComponent],
  templateUrl: './deployment-details.component.html',
  styleUrl: './deployment-details.component.scss'
})
export class DeploymentDetailsComponent implements OnInit {
  @Output() closeModalEvent = new EventEmitter<void>();
  selectedTabIndex = 0;

  constructor(private router:Router) { }

  ngOnInit(): void {
    console.log('details')
  }
  onTabChange(event: number) {
    this.selectedTabIndex = event;
  }

  onCloseClicked() {
    this.closeModalEvent.emit();
  }
  goToNextTab(): void {
    if (this.selectedTabIndex < 4) {
      this.selectedTabIndex++;
    }
  }
  goBack(){
    this.router.navigate(['/deployment'])
  }
}
