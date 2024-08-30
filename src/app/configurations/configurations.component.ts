import { Component, OnInit } from '@angular/core';
import { DeploymentsService } from '../services/deployments.service';
import { Router, RouterLink } from '@angular/router';
import { DefaultHeaderComponent } from 'src/app/layout';
import {
  ContainerComponent, ShadowOnScrollDirective,
  CardGroupComponent, CardComponent, CardBodyComponent
} from '@coreui/angular';

import { SharedService } from '../services/shared.service';
import { CommonModule } from '@angular/common';
import { ConfigTableComponent } from './config-table/config-table.component';
import {  Subscription } from 'rxjs';
@Component({
  selector: 'app-configurations',
  standalone: true,
  imports: [RouterLink, DefaultHeaderComponent,
    DefaultHeaderComponent, ContainerComponent, ShadowOnScrollDirective, CardGroupComponent,
    CardComponent, CardBodyComponent, CommonModule, ConfigTableComponent],
  templateUrl: './configurations.component.html',
  styleUrl: './configurations.component.scss',
  providers: [DeploymentsService]
})
export class ConfigurationsComponent implements OnInit {

  tableData = [];
  private subscription: Subscription | undefined;

  constructor(private http: DeploymentsService, private router: Router, private sharedService: SharedService) {
    const storedValue = this.sharedService.getCookie('environment');
    if (storedValue) {
      this.getAvailableConfigs(JSON.parse(storedValue));
    }
  }

  ngOnInit(): void {

   this.subscription = this.sharedService.envValueChange$.subscribe(value => {
      this.getAvailableConfigs(value);
    });
  }
  getAvailableConfigs(value: any) {
    if (value.id) {
      this.http.getConfigList(value.id).subscribe((res: any) => {
        if (res.success) {
          this.tableData = res.data;
        }
      }, error => {
        this.tableData = [];
      })
    }
  }

  createConfig() {
    this.router.navigate(['/create-config']);
  }
  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
  }
}
