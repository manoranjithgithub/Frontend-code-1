import { Component, OnInit } from '@angular/core';
import {Router} from '@angular/router';
import { CardBodyComponent,CardComponent,CardGroupComponent,NavComponent, NavItemComponent, NavLinkDirective, TabContentRefDirective, TabContentComponent, RoundedDirective, TabPaneComponent,
  FormControlDirective,  FormCheckInputDirective,
  FormCheckLabelDirective, FormDirective, FormCheckComponent
 } from '@coreui/angular';
import { ReactiveFormsModule } from '@angular/forms';
import {ResourceQuotaComponent} from './resource-quota/resource-quota.component';
import {ServiceQuotaComponent} from './service-quota/service-quota.component';
import {ObservabilityLoggingComponent} from './observability-logging/observability-logging.component';
import { LoaderComponent } from '../loader/loader.component';
@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CardGroupComponent, CardComponent, CardBodyComponent, NavComponent, NavItemComponent, NavLinkDirective,
    TabContentRefDirective, TabContentComponent, TabPaneComponent,FormControlDirective,
    FormCheckInputDirective,FormCheckLabelDirective, FormDirective, FormCheckComponent,ReactiveFormsModule,
    ResourceQuotaComponent,ServiceQuotaComponent,ObservabilityLoggingComponent,LoaderComponent  ],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss'
})
export class SettingsComponent  {


}
