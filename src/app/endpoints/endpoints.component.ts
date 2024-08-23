import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterOutlet } from '@angular/router';

import { DefaultHeaderComponent } from 'src/app/layout';
import {
  ContainerComponent, ShadowOnScrollDirective, InputGroupComponent, InputGroupTextDirective,
  FormControlDirective, CardGroupComponent, CardComponent, CardBodyComponent, FormCheckInputDirective,
  FormCheckLabelDirective, FormDirective, FormCheckComponent
} from '@coreui/angular';
import { DeploymentsService } from '../services/deployments.service';
import { Observable, Subscription } from 'rxjs';
import { ListItem } from '../shared/modal/list-item.model';
import { Store, select } from '@ngrx/store';
import { selectSelectedValue } from '../shared/store/dropdown.selectors';
import { ToastrService } from 'ngx-toastr';
import { SharedService } from '../services/shared.service';
import{EndpointTableComponent} from './endpoint-table/endpoint-table.component';

@Component({
  selector: 'app-endpoints',
  standalone: true,
  imports: [
    CommonModule, RouterLink, RouterOutlet,
    DefaultHeaderComponent, ContainerComponent, ShadowOnScrollDirective, InputGroupComponent,
    InputGroupTextDirective, FormControlDirective, CardGroupComponent, CardComponent, FormCheckInputDirective,
    FormCheckLabelDirective, CardBodyComponent, FormDirective, FormCheckComponent, CommonModule,
    EndpointTableComponent
  ],
  templateUrl: './endpoints.component.html',
  styleUrls: ['./endpoints.component.scss'],
  providers: [DeploymentsService]
})
export class EndpointsComponent implements OnInit {

  selectedValue$: Observable<ListItem | null>;
  envId = '';
  rowData = [];

  private subscription: Subscription | undefined;

  constructor(
    private http: DeploymentsService,
    private store: Store,
    private toaster: ToastrService,
    private router: Router,
    private sharedService: SharedService
  ) {
    this.selectedValue$ = this.store.pipe(select(selectSelectedValue));

  }

  ngOnInit(): void {

    this.subscription = this.selectedValue$.subscribe(value => {
      if (value) {
        this.envId = value.id;
        this.getEnvironment();
      }
    })

  }

  getEnvironment(): void {
    if (this.envId) {
      this.http.getEndPoints(this.envId).subscribe((res: any) => {
        if (res.success) {
          this.rowData = res.data;
        }
      }, () => {
        this.rowData = [];
      });
    }
  }

  
  addEnvironment(): void {
    this.router.navigate(['/create-endpoint'])
  }
  
  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
  }
}