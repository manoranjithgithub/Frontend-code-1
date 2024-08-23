import { AfterViewInit, Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterOutlet } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';

import { DefaultHeaderComponent } from 'src/app/layout';
import { ContainerComponent, ShadowOnScrollDirective } from '@coreui/angular';
import { ModalComponent } from '../shared/model/model.component';
import { DeploymentsService } from '../services/deployments.service';
import { Observable, Subscription } from 'rxjs';
import { Store, select } from '@ngrx/store';
import { selectSelectedValue } from '../shared/store/dropdown.selectors';
import { ListItem } from '../shared/modal/list-item.model';
import { SharedService } from '../services/shared.service';
import {DeploymentTableComponent} from './deployment-table/deployment-table.component';

@Component({
  selector: 'app-deployments',
  standalone: true,
  imports: [
    ReactiveFormsModule, CommonModule, RouterLink, RouterOutlet,
    DefaultHeaderComponent, ContainerComponent, ShadowOnScrollDirective, ModalComponent,
    DeploymentTableComponent
  ],
  templateUrl: './deployments.component.html',
  styleUrls: ['./deployments.component.scss'],
  providers: [DeploymentsService]
})
export class DeploymentsComponent implements OnInit, OnDestroy {
  @ViewChild('createEnvironmentModel') private createEnvironmentModel!: ModalComponent;
  deployments: any[] = [];





  public createEnvironmentConfig: any = {
    modalTitle: 'Create Environment',
    width: '500px',
    hideDismissButton: () => true,
    hideCloseButton: () => true
  };

  environmentForm!: FormGroup;
  submitted = false;



  selectedValue$: Observable<ListItem | null>;
  private subscription: Subscription | undefined;

  tableData = []

  constructor(
    private fb: FormBuilder,
    private deploymentsService: DeploymentsService,
    private store: Store, private sharedService: SharedService
  ) {
    this.selectedValue$ = this.store.pipe(select(selectSelectedValue));

  }

  ngOnInit(): void {

    this.initializeForms();
    this.subscription = this.selectedValue$.subscribe(value => {
      if (value) {
        this.getEnvironment(value);
      }
    });

  }



  initializeForms(): void {
    this.environmentForm = this.fb.group({
      environmentName: ['', Validators.required]
    });
  }

  getEnvironment(env: any): void {
    if (env) {
      this.deploymentsService.getDeployments(env.id).subscribe((res: any) => {
        if (res.success) {
          this.tableData = res.data;
        }
      });
    } else {
      this.createEnvironmentModel.open();
    }
  }

  createEnvironment(): void {
    this.submitted = true;
    if (this.environmentForm.valid) {
      this.closeModal();
    }
  }

  closeModal(): void {
    this.createEnvironmentModel.close();
  }

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
  }
}
