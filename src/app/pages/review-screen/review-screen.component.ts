import { Component,  Output, EventEmitter, ViewEncapsulation, ViewChild } from '@angular/core';
import { DeploymentsService } from '../deployments/deployment.service';
import { AgGridAngular, AgGridModule } from 'ag-grid-angular';
import { CommonModule, Location  } from '@angular/common';
import { LoaderComponent } from '../../shared/components/loader/loader.component';
import { Router } from '@angular/router';
import { SharedService } from '../../shared/services/shared.service';
import { MatStepper, MatStepperModule } from '@angular/material/stepper';
import { SelectedRepoDetails } from '../../core/models/deployment.model';
import { ToastrService } from 'ngx-toastr';
import { WebsocketService } from '../../core/services/websocket.service';
@Component({
  selector: 'app-review-screen',
  standalone: true,
  imports: [CommonModule, AgGridModule, LoaderComponent, MatStepperModule],
  templateUrl: './review-screen.component.html',
  styleUrl: './review-screen.component.scss',
  providers: [DeploymentsService],
  encapsulation: ViewEncapsulation.None
})
export class ReviewScreenComponent {
  @ViewChild('stepper') stepper!: MatStepper;
  mergedData: any;
  review: any;
  constructor(private deploymentsService: DeploymentsService,   private router: Router, private location: Location,   private shared: SharedService, private toaster: ToastrService, private websocketService: WebsocketService ) { }
  configData: any;
  formData: any;
  selectedVCS: string = '';
  selectedRepoDetails!: SelectedRepoDetails;
  selectedFile: File | null = null;
  @Output() goToNewDeployModel = new EventEmitter<boolean>();
  ngOnInit() {
    this.formData = history.state.AllformData;
   
    this.shared.reviewFormData$.subscribe(reviewData => {
      if (reviewData) {
        console.log('Received form Review all data:', reviewData);
        this.review = reviewData;
      }
    });
}

  goBack() {
  this.location.back();
  }
  newDeploy() {
  this.router.navigate(['/deployment'])
  this.goToNewDeployModel.emit(true);
  console.log('New Deploy Model', this.goToNewDeployModel.emit(true));
}

submitChanges() {
  console.log('review.config:', this.review?.config);
  const environment = this.shared.getCookie('environment');
  const envId = environment ? JSON.parse(environment).id : null;
  console.log('Reviewtype',this.review.stepOne.type);

  const {
    build_command,
    ephemeral_storage,
    health_endpoint,
    instance_type,
    name,
    replicas,
    start_command,
    storage,
    
  } = this.review.config;

  const req = {
    envId,
    name,
    type: this.review.stepOne.type,
    provider: this.review.config.provider,
    repoUrl: this.review.repoUrl,
    branchName: this.review.config.branchName,
    zipFileName: this.selectedVCS === 'zip' ? this.selectedFile?.name : null,
    replicas,
    instanceType: instance_type,
    buildCommand: build_command ?? null,
    startCommand: start_command ?? null,
    healthEndpoint: health_endpoint ?? null,
    storage,
    ephemeralStorage: ephemeral_storage ?? null
  };

  this.deploymentsService.createDeployement(req).subscribe({
    next: (res: any) => {
      if (res.status?.toLowerCase() === 'success') {
        this.toaster.success(res?.message);
        this.websocketService.sendMessage({ messages: 'new message' });
      }
    },
    error: (err) => {
     //  this.toaster.error(err);
    }
  });

  this.router.navigate(['/deployment']);
  this.goToNewDeployModel.emit(true);
}

}
