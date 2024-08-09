import { Component, computed, DestroyRef, EventEmitter, inject, Input, Output } from '@angular/core';
import {
  AvatarComponent,
  BadgeComponent,
  BreadcrumbRouterComponent,
  ColorModeService,
  ContainerComponent,
  DropdownComponent,
  DropdownDividerDirective,
  DropdownHeaderDirective,
  DropdownItemDirective,
  DropdownMenuDirective,
  DropdownToggleDirective,
  HeaderComponent,
  HeaderNavComponent,
  HeaderTogglerDirective,
  NavItemComponent,
  NavLinkDirective,
  ProgressBarDirective,
  ProgressComponent,
  SidebarToggleDirective,
  TextColorDirective,
  ThemeDirective
} from '@coreui/angular';
import { NgForOf, NgIf, NgStyle, NgTemplateOutlet } from '@angular/common';
import { ActivatedRoute, RouterLink, RouterLinkActive } from '@angular/router';
import { IconDirective } from '@coreui/icons-angular';
import{DeploymentsService} from '../../../services/deployments.service';
import { AuthService } from 'src/app/services/auth.service';

interface ListItem {
  id: string;
  name: string;
  namespace: string | null;
  clusterID: string;
  userID: string;
}

@Component({
  selector: 'app-default-header',
  templateUrl: './default-header.component.html',
  styleUrls:['./default-header.component.scss'],
  standalone: true,
  imports: [ContainerComponent, HeaderTogglerDirective, SidebarToggleDirective, 
    IconDirective, HeaderNavComponent, NavItemComponent, NavLinkDirective, RouterLink,
     RouterLinkActive, NgTemplateOutlet, BreadcrumbRouterComponent, ThemeDirective, 
     DropdownComponent, DropdownToggleDirective, TextColorDirective, AvatarComponent, 
     DropdownMenuDirective, DropdownHeaderDirective, DropdownItemDirective, BadgeComponent,
      DropdownDividerDirective, ProgressBarDirective, ProgressComponent, NgStyle,NgForOf,NgIf
    ],
    providers:[DeploymentsService]
})
export class DefaultHeaderComponent extends HeaderComponent {

  readonly #activatedRoute: ActivatedRoute = inject(ActivatedRoute);
  readonly #colorModeService = inject(ColorModeService);
  readonly colorMode = this.#colorModeService.colorMode;
  readonly #destroyRef: DestroyRef = inject(DestroyRef);

  readonly colorModes = [
    { name: 'light', text: 'Light', icon: 'cilSun' },
    { name: 'dark', text: 'Dark', icon: 'cilMoon' },
    { name: 'auto', text: 'Auto', icon: 'cilContrast' }
  ];

  readonly icons = computed(() => {
    const currentMode = this.colorMode();
    return this.colorModes.find(mode=> mode.name === currentMode)?.icon ?? 'cilSun';
  });

  listOfEnviroinments : ListItem[] | undefined;
  @Output() selectedEnvironmentFn = new EventEmitter<any>();
  selectedEnvironment: string ='';

  constructor(private http: DeploymentsService, private authService:AuthService) {
    super();
      this.http.getEnvironment().subscribe({
        next: (response:any) => {
          this.listOfEnviroinments = response.data;
          this.getSelectedEnv(response.data[0]);
        },
        error: (error) => {
          console.error(error);
        }
      });
  }

  @Input() sidebarId: string = 'sidebar1';

  getSelectedEnv(env:any){
    this.selectedEnvironmentFn.emit(env);
    this.selectedEnvironment = env?.name;
  }
  logout(){
    this.authService.logout();
  }
}
