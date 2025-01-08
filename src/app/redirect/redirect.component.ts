import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { DeploymentsService } from '../services/deployments.service';

@Component({
  selector: 'app-redirect',
  standalone: true,
  imports: [],
  templateUrl: './redirect.component.html',
  styleUrl: './redirect.component.scss',
  providers: [DeploymentsService]
})
export class RedirectComponent implements OnInit {
  authorizationCode: string = '';
  user: any;
  
  constructor(private active: ActivatedRoute, private deploymentService: DeploymentsService, private router: Router,
    private toaster: ToastrService
  ) {}

  ngOnInit() {
    this.active.queryParams.subscribe(params => {
      if(params['error'] === "access_denied"){
        this.authorizationCode = '';
        this.router.navigate(['/deployment']);
        this.toaster.error('Access denied');
        return;
      }
      this.authorizationCode = params['code'];
    });
    if (this.authorizationCode != '' && this.authorizationCode != undefined)
      this.deploymentService.getCallback(this.authorizationCode).subscribe((data: any) => {
        this.getUserProfile();
        this.router.navigate(['/deployment']);
      },
      err=>{console.log(err)
        this.router.navigate(['/deployment']);
        this.toaster.error('Error in authorization');
        })
  }

  getUserProfile(){
    this.deploymentService.getUserProfile().subscribe((data:any)=>{
        this.user = data;
        localStorage.setItem('userId', this.user?.user_id);
        this.toaster.success('Successfully authenticated');
    },
  err => {console.log(err)
    this.toaster.error('Error in getting user profile');
  })
  }
}
