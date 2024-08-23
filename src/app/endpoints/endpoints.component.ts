import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { DefaultHeaderComponent } from 'src/app/layout';
import {
  ContainerComponent, ShadowOnScrollDirective, InputGroupComponent, InputGroupTextDirective,
  FormControlDirective, CardGroupComponent, CardComponent, CardBodyComponent, FormCheckInputDirective,
  FormCheckLabelDirective, FormDirective, FormCheckComponent
} from '@coreui/angular';
import { DeploymentsService } from '../services/deployments.service';
import { ToastrService } from 'ngx-toastr';
import { SharedService } from '../services/shared.service';
import { EndpointTableComponent } from './endpoint-table/endpoint-table.component';
import { Subscription } from 'rxjs';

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
export class EndpointsComponent implements OnInit, OnDestroy {

  rowData = [];
  private subscription: Subscription | undefined;

  constructor(
    private http: DeploymentsService,
    private toaster: ToastrService,
    private router: Router,
    private sharedService: SharedService
  ) {
    const storedValue = localStorage.getItem('selectedEnvironment');
    if (storedValue) {
      this.getEnvironment(JSON.parse(storedValue));
    }
  }

  ngOnInit(): void {
    this.subscription = this.sharedService.envValueChange$.subscribe(value => {
      this.getEnvironment(value);
    });

  }

  getEnvironment(value: any): void {
    this.http.getEndPoints(value.id).subscribe((res: any) => {
      if (res.success) {
        this.rowData = res.data;
      }
    }, () => {
      this.rowData = [];
    });
  }


  addEnvironment(): void {
    this.router.navigate(['/create-endpoint'])
  }
  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
  }
}