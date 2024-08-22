import { Component, computed, DestroyRef, EventEmitter, inject, Input, OnInit, Output } from '@angular/core';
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
import { CommonModule, NgTemplateOutlet } from '@angular/common';
import { ActivatedRoute, RouterLink, RouterLinkActive } from '@angular/router';
import { IconDirective } from '@coreui/icons-angular';
import { AuthService } from 'src/app/services/auth.service';
import { Store, select } from '@ngrx/store';
import { DropdownState } from 'src/app/shared/store/dropdown.reducer';
import { Observable } from 'rxjs';
import { loadItems, updateSelectedValue } from 'src/app/shared/store/dropdown.actions';
import { ListItem } from 'src/app/shared/modal/list-item.model';
import {SharedService} from '../../../services/shared.service';

@Component({
  selector: 'app-default-header',
  templateUrl: './default-header.component.html',
  styleUrls: ['./default-header.component.scss'],
  standalone: true,
  imports: [ContainerComponent, HeaderTogglerDirective, SidebarToggleDirective,
    IconDirective, HeaderNavComponent, NavItemComponent, NavLinkDirective, RouterLink,
    RouterLinkActive, NgTemplateOutlet, BreadcrumbRouterComponent, ThemeDirective,
    DropdownComponent, DropdownToggleDirective, TextColorDirective, AvatarComponent,
    DropdownMenuDirective, DropdownHeaderDirective, DropdownItemDirective, BadgeComponent,
    DropdownDividerDirective, ProgressBarDirective, ProgressComponent, CommonModule
  ],
})
export class DefaultHeaderComponent extends HeaderComponent implements OnInit{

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
    return this.colorModes.find(mode => mode.name === currentMode)?.icon ?? 'cilSun';
  });

  listOfEnviroinments!: Observable<ListItem[]>;
  selectedEnvironment: string = '';
  itemsArray: any = [];

  constructor(private authService: AuthService, private store: Store<{ dropdown: DropdownState }>,
    private sharedService: SharedService
  ) {
    super();
    this.listOfEnviroinments = this.store.pipe(select(state => state.dropdown.items));
    if (this.listOfEnviroinments) {
      this.listOfEnviroinments.subscribe({
        next: (items: any) => {
          this.itemsArray = items?.data;
          if (items?.data) {
            const storedValue = localStorage.getItem('selectedEnvironment');
            if (storedValue) {
              this.store.dispatch(updateSelectedValue({ selectedValue: JSON.parse(storedValue) }));
              this.selectedEnvironment = JSON.parse(storedValue)?.name;
            } else {
              this.getSelectedEnv(items?.data[0])
            }

          }

        },
        error: err => {
          console.error('Error fetching environments:', err);
        }
      });
    }


  }

  @Input() sidebarId: string = 'sidebar1';

  ngOnInit(): void {
    this.store.dispatch(loadItems());
  }

  setTheme(color:any){
    this.colorMode.set(color);
    this.sharedService.emitValueChange(color);
    this.#colorModeService.setStoredTheme('selectedTheme', color);
  }
  getSelectedEnv(env: any) {
    localStorage.setItem('selectedEnvironment', JSON.stringify(env));
    this.store.dispatch(updateSelectedValue({ selectedValue: env }));
    this.selectedEnvironment = env?.name;
  }
  logout() {
    this.authService.logout();
  }
}
