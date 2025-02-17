import { Component, OnInit } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { Title } from '@angular/platform-browser';

import { IconSetService } from '@coreui/icons-angular';
import { iconSubset } from './core/icons/icon-subset';
import { HTTP_INTERCEPTORS, HttpClientModule } from '@angular/common/http';

@Component({
    selector: 'app-root',
    standalone:true,
    template: '<router-outlet />',
    imports: [RouterOutlet, HttpClientModule]
})
export class AppComponent implements OnInit {
  title = 'NIMBUZ';

  constructor(
    private router: Router,
    private titleService: Title,
    private iconSetService: IconSetService
  ) {
    this.titleService.setTitle(this.title);
    // iconSet singleton
    this.iconSetService.icons = { ...iconSubset };
  }

  ngOnInit(): void {
    this.router.events.subscribe((evt) => {
      if (!(evt instanceof NavigationEnd)) {
        return;
      }
    });
  }
}
