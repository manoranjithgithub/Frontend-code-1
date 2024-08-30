import { Component,  OnDestroy,  OnInit } from '@angular/core';
import { DeploymentsService } from '../services/deployments.service';
import { Router, RouterLink } from '@angular/router';
import { DefaultHeaderComponent } from 'src/app/layout';
import {
  ContainerComponent, ShadowOnScrollDirective, CardGroupComponent, CardComponent, CardBodyComponent
} from '@coreui/angular';
import { SharedService } from '../services/shared.service';
import { CommonModule } from '@angular/common';
import {SecretsTableComponent} from './secrets-table/secrets-table.component';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-secrets',
  standalone: true,
  imports: [RouterLink, DefaultHeaderComponent,
    DefaultHeaderComponent, ContainerComponent, ShadowOnScrollDirective, CardGroupComponent,
    CardComponent, CardBodyComponent, CommonModule, SecretsTableComponent],
  templateUrl: './secrets.component.html',
  styleUrl: './secrets.component.scss',
  providers: [DeploymentsService]
})
export class SecretsComponent implements OnInit, OnDestroy {
  
  envId: string = '';

  tableData =[];
  private subscription: Subscription | undefined;

  constructor(private http: DeploymentsService, private router: Router,
    private sharedService: SharedService
  ) {
    const storedValue = this.sharedService.getCookie('environment');
    if (storedValue) {
      this.getAvailableSecrets(JSON.parse(storedValue).id);
    }
  }

  ngOnInit(): void {
    this.subscription = this.sharedService.envValueChange$.subscribe((value:any) => {
      this.getAvailableSecrets(value.id);
    });
   
  }
  getAvailableSecrets(value: any) {
    this.envId = value
    if (this.envId) {
      this.http.getSecretsList(this.envId).subscribe((res: any) => {
        if (res.success) {
          this.tableData = res.data;
        }
      }, error => {
        this.tableData = [];
      })
    }
  }
  
  createSecret() {
    this.router.navigate(['/create-secret']);
  }

  ngOnDestroy(): void {
      this.subscription?.unsubscribe();
  }
}
