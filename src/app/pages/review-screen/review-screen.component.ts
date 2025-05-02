import { Component, Output, EventEmitter, ViewEncapsulation, OnInit, Input } from '@angular/core';
import { DeploymentsService } from '../deployments/deployment.service';
import { CommonModule, Location } from '@angular/common';
import { Router } from '@angular/router';
import { SharedService } from '../../shared/services/shared.service';
import { ToastrService } from 'ngx-toastr';
import { WebsocketService } from '../../core/services/websocket.service';
@Component({
  selector: 'app-review-screen',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './review-screen.component.html',
  styleUrl: './review-screen.component.scss',
  providers: [DeploymentsService],
  encapsulation: ViewEncapsulation.None
})
export class ReviewScreenComponent implements OnInit {

  review: any;
  @Input() generalDetails: any;
  @Input() envData: any;
  @Input() secretData: any;
  @Output() editSelectedStep = new EventEmitter<number>();

  constructor(private deploymentsService: DeploymentsService, private router: Router,
    private location: Location, private shared: SharedService, private toaster: ToastrService,
    private websocketService: WebsocketService) { }

  ngOnInit() {
    console.log(this.envData)
    console.log(this.secretData)
  }

  goBack() {
    this.location.back();
  }

  submitChanges() {
    const environment = this.shared.getCookie('environment');
    const envId = environment ? JSON.parse(environment).id : null;
    console.log('EnvID data', envId);
    console.log('Reviewtype', this.review.stepOne.type);

    const {
      build_command,
      ephemeral_storage,
      health_endpoint,
      instance_type,
      name,
      replicas,
      start_command,
      storage,
      type,
      port,
    } = this.review.stepOne;

    const req = {
      envId,
      name,
      type,
      repoUrl: this.review.repoUrl,
      branchName: this.review.stepOne.selectedBranch,
      replicas,
      instanceType: instance_type,
      buildCommand: build_command ?? null,
      startCommand: start_command ?? null,
      healthEndpoint: health_endpoint ?? null,
      storage,
      ephemeralStorage: ephemeral_storage ?? null,
      port
    };

    console.log('Request Data:', req);

    this.deploymentsService.createDeployement(req).subscribe({
      next: (res: any) => {
        if (res.status?.toLowerCase() === 'success') {
          this.toaster.success(res?.message);
          this.websocketService.sendMessage({ messages: 'new message' });
          this.router.navigate(['/deployment']);
        }
      },
      error: (err) => {
        this.toaster.error(err);
      }
    });
  }
  objectKeys(obj: object) {
    return Object.keys(obj);
  }
  edit(step: number) {
    this.editSelectedStep.emit(step)
  }
}
