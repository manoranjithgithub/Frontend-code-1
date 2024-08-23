import { Component, OnDestroy, OnInit } from '@angular/core';
import { DeploymentsService } from '../services/deployments.service';
import { ListItem } from '../shared/modal/list-item.model';
import { Store, select } from '@ngrx/store';
import { selectSelectedValue } from '../shared/store/dropdown.selectors';
import { Observable, Subscription } from 'rxjs';
import { Router, RouterLink } from '@angular/router';
import { DefaultHeaderComponent } from 'src/app/layout';
import {
  ContainerComponent, ShadowOnScrollDirective,
  CardGroupComponent, CardComponent, CardBodyComponent
} from '@coreui/angular';

import { SharedService } from '../services/shared.service';
import { CommonModule } from '@angular/common';
import { ConfigTableComponent } from './config-table/config-table.component';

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
export class ConfigurationsComponent implements OnInit, OnDestroy {

  selectedValue$: Observable<ListItem | null>;

  envId: string = '';

  private subscription: Subscription | undefined;

  tableData = [];

  constructor(private http: DeploymentsService, private store: Store, private router: Router,
    private sharedService: SharedService
  ) {
    this.selectedValue$ = this.store.pipe(select(selectSelectedValue));

  }

  ngOnInit(): void {
    this.subscription = this.selectedValue$.subscribe(value => {
      if (value) {
        this.getAvailableSecrets(value);
      }
    });

  }
  getAvailableSecrets(value: any) {
    this.envId = value.id
    if (this.envId) {
      this.http.getConfigList(this.envId).subscribe((res: any) => {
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
