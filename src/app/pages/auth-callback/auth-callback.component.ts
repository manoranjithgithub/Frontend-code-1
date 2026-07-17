import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';
import { CasdoorService } from '../../core/services/casdoor.service';

@Component({
    selector: 'app-auth-callback',
    template: `
    <div class="d-flex justify-content-center align-items-center vh-100">
      <div class="text-center">
        <div class="spinner-border text-primary" role="status">
          <span class="visually-hidden">Loading...</span>
        </div>
        <p class="mt-3">Processing authentication...</p>
      </div>
    </div>
  `,
    standalone: true,
    imports: [CommonModule]
})
export class AuthCallbackComponent implements OnInit {
    constructor(
        private route: ActivatedRoute,
        private router: Router,
        private authService: AuthService,
        private casdoorService: CasdoorService,
        private toastr: ToastrService
    ) { }

    ngOnInit(): void {
        this.handleAuthCallback();

    }

    private handleAuthCallback(): void {
        this.route.queryParams.subscribe(params => {
            const code = params['code'];
            const state = params['state'];
            const error = params['error'];

            if (error) {
                this.toastr.error('Authentication failed: ' + error);
               this.authService.login()
                return;
            }

            if (code && state) {
                this.casdoorService.getCasdoorToken(code, state).subscribe({
                    next: (res: any) => {
                        if (res.status === 'success') {
                            this.authService.setAccessToken(res.data);
                            // this.toastr.success('Login successful!');
                            // Redirect to intended route or default to projects
                            const returnUrl = sessionStorage.getItem('returnUrl') || '/projects';
                            sessionStorage.removeItem('returnUrl');
                            this.router.navigate([returnUrl]);
                        } else {
                            this.toastr.error('Authentication failed');
                            this.authService.login()
                        }
                    },
                    error: (error) => {
                        console.error('Authentication error:', error);
                        this.toastr.error('Authentication failed');
                       this.authService.login()
                    }
                });
            } else {
                this.toastr.error('Invalid authentication response');
                this.authService.login()
            }
        });
    }
}
