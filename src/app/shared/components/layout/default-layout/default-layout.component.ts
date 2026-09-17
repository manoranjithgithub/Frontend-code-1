import { Component, computed, ElementRef, HostListener, inject, OnDestroy, OnInit, Renderer2, ViewChild, ViewEncapsulation } from '@angular/core';
import { ActivatedRoute, NavigationEnd, NavigationStart, Router, RouterLink, RouterOutlet, Event as RouterEvent } from '@angular/router';
import { NgScrollbar } from 'ngx-scrollbar';

import { IconDirective } from '@coreui/icons-angular';
import {
  ColorModeService,
  ContainerComponent,
  DropdownComponent,
  DropdownItemDirective,
  DropdownMenuDirective,
  DropdownToggleDirective,
  ShadowOnScrollDirective,
  SidebarBrandComponent,
  SidebarComponent,
  SidebarFooterComponent,
  SidebarHeaderComponent,
  SidebarNavComponent,
  SidebarToggleDirective,
  SidebarTogglerDirective,
} from '@coreui/angular';

import { navItems } from './_nav';
import { CommonModule, NgIf } from '@angular/common';
import { DefaultFooterComponent } from './default-footer/default-footer.component';
import { DefaultHeaderComponent } from './default-header/default-header.component';
import { AuthService } from '../../../../core/services/auth.service';
import { DeploymentsService } from '../../../services/deployments.service';
import { BreadCrumbComponent } from '../../bread-crumb/bread-crumb.component';
import { pageHeaders } from '../../../../core/constants/app.constants';
import { Title } from '@angular/platform-browser';
import { delay, filter, tap } from 'rxjs/operators';
import { SharedService } from '../../../services/shared.service';
import { SidebarService } from '../../../services/sidebar.service';
import { SwitchProjectComponent } from "../switch-project/switch-project.component";
import { PermissionService } from '../../../services/permission.service';
import { ToastrService } from 'ngx-toastr';
import { LoaderComponent } from '../../loader/loader.component';
import { ProjectsService } from '../../../../pages/projects/projects.service';
import { LayoutActionService } from '../../../services/layout-action.service';
import { environment } from '../../../../../environments/environment';
import { PricingsService } from '../../../../pages/billing/pricing.service';

// function isOverflown(element: HTMLElement) {
//   return (
//     element.scrollHeight > element.clientHeight ||
//     element.scrollWidth > element.clientWidth
//   );
// }

@Component({
  selector: 'app-dashboard',
  standalone: true,
  templateUrl: './default-layout.component.html',
  styleUrls: ['./default-layout.component.scss'],
  imports: [
    SidebarComponent,
    SidebarHeaderComponent,
    SidebarBrandComponent,
    RouterLink,
    NgScrollbar,
    SidebarNavComponent,
    SidebarFooterComponent,
    SidebarToggleDirective,
    SidebarTogglerDirective,
    DefaultHeaderComponent,
    ShadowOnScrollDirective,
    ContainerComponent,
    RouterOutlet,
    CommonModule,
    BreadCrumbComponent,
    SwitchProjectComponent,
    LoaderComponent,
    DropdownComponent, DropdownItemDirective, DropdownMenuDirective, DropdownToggleDirective
  ],
  providers: [DeploymentsService, ProjectsService],
  encapsulation: ViewEncapsulation.None
})
export class DefaultLayoutComponent implements OnInit, OnDestroy {
  public navItems = navItems;
  isScrolled = false;
  userInfo: any;
  pageHeaders = pageHeaders;
  pageTitle: string = '';
  subText: string = '';
  currentUrl: string = '';
  showSwitchProject = false;
  showBillingCard = false;
  isClosing = false;
  billingToastData: { availableCredit: number; currency?: string } | null = null;
  billingCardLoaded = false;
  private billingCardRequestStarted = false;
  private billingCardInterval?: any;

  readonly #colorModeService = inject(ColorModeService);
  readonly colorMode = this.#colorModeService.colorMode;
  @ViewChild('sidebar1', { read: ElementRef }) sidebarRef!: ElementRef;
  @ViewChild(RouterOutlet, { static: true }) routerOutlet!: RouterOutlet;
  showPageActionButton = false;
  openDropdown = '';
  selectedItemFromCom: string | null = null;
  pageActionState: any = null;
  currentUser: string = '';
  savedTheme: string = '';
  sidebarVisible = false;
  currentProjectName: string = 'N/A';
  currentEnvName: string = 'N/A';

  constructor(private authService: AuthService, private deployemntService: DeploymentsService,
    private router: Router, private titleService: Title, private ac: ActivatedRoute,
    private sharedService: SharedService, private sidebarService: SidebarService, private renderer: Renderer2,
    private toastr: ToastrService, private projectService: ProjectsService,
    private layoutActionService: LayoutActionService,
    public permissionService: PermissionService,
    private pricingService: PricingsService
  ) {
    this.#colorModeService.localStorageItemName.set('theme-default');

    this.router.events.pipe(
      filter((event): event is NavigationStart | NavigationEnd =>
        event instanceof NavigationStart || event instanceof NavigationEnd
      ),
      tap((event: NavigationStart | NavigationEnd) => {
        if (event instanceof NavigationStart) {
          const allowedRoutes = [
            '/projects',
            '/projects/create-environment',
            '/account-settings',
            '/projects/project-preferences',
            '/support',
            '/login'
          ];
          const publicRoutes = ['/', '/login', '/create-account', '/logout', '/login', '/forgot-password'];
          // show Users only to non-nimbuz owners who are global admins
          if (this.currentUser !== 'nimbuz' && this.permissionService.canAdminGlobal()) {
            allowedRoutes.push('/users-list');
          }
          // allow create-project route only for global admins
          if (this.permissionService.canAdminGlobal()) {
            allowedRoutes.push('/projects/create-project');
          }
          // allow create-environment only for global admins or users with write access to current project
          const currentProjectId = this.getCurrentProjectId();
          if (this.permissionService.canAdminGlobal() || this.permissionService.canWriteForCurrentUser(currentProjectId, null)) {
            allowedRoutes.push('/projects/create-environment');
          }

          const environment = localStorage.getItem('environment'); 
          const project = localStorage.getItem('project');

          const isProjectMissing = !project || project === 'undefined';
          const isEnvironmentMissing = !environment || environment === 'undefined';

          const urlWithoutParams = event.url.split('?')[0];
          // prevent direct navigation to /users-list for unauthorized users
          const canAccessUsers = (this.currentUser !== 'nimbuz' && this.permissionService.canAdminGlobal());
          if (urlWithoutParams.startsWith('/users-list') && !canAccessUsers) {
            this.toastr.warning('You are not authorized to view that page.');
            this.router.navigateByUrl('/projects', { replaceUrl: true });
            return;
          }
          const isAllowed = allowedRoutes.some(route => urlWithoutParams.startsWith(route));
          const isPublicRoute = publicRoutes.includes(urlWithoutParams);

          if ((isProjectMissing || isEnvironmentMissing) && !isAllowed && !isPublicRoute) {
            this.toastr.warning('Please select a project and environment before continuing.');
            this.router.navigateByUrl('/projects', { replaceUrl: true });
            return;
          }
        }

        if (event instanceof NavigationEnd) {
          this.updateTitle();
          this.updateButtonVisibility();
          this.updateCurrentSelectionNames();
        }

        this.currentUrl = this.router.url;
      })
    ).subscribe();

    this.layoutActionService.extraTitle$.subscribe(title => {
      this.selectedItemFromCom = title;
    });
    this.layoutActionService.actionState$.subscribe(state => {
      this.pageActionState = state;
    });

  }

  getCurrentProjectId(): string | undefined {
    const p = localStorage.getItem('project');
    if (!p || p === 'undefined') return undefined;
    try {
      const parsed = JSON.parse(p);
      return parsed?.id || undefined;
    } catch {
      // stored value may already be a plain id string
      return p || undefined;
    }
  }

  getCurrentEnvId(): string | undefined {
    const e = localStorage.getItem('environment');
    if (!e || e === 'undefined') return undefined;
    try {
      const parsed = JSON.parse(e);
      return parsed?.id || undefined;
    } catch {
      return e || undefined;
    }
  }

  updateCurrentSelectionNames() {
    const envStr = localStorage.getItem('environment');
    const projectStr = localStorage.getItem('project');

    const env = this.parseStoredItem(envStr);
    const project = this.parseStoredItem(projectStr);

    const projectName = typeof project === 'string'
      ? project
      : project?.name || project?.projectName || project?.projectname || project?.id;
    const envName = typeof env === 'string'
      ? env
      : env?.name || env?.environment || env?.envname || env?.id;

    this.currentProjectName = projectName || 'N/A';
    this.currentEnvName = envName || 'N/A';
  }

  private parseStoredItem(item: string | null): any {
    if (!item) {
      return {};
    }
    try {
      return JSON.parse(item);
    } catch {
      return item;
    }
  }

  @HostListener('window:scroll', [])
  onScroll() {
    this.isScrolled = window.scrollY > 50;
  }

  onScrollbarUpdate($event: any) {
    // console.log($event.verticalUsed)

  }

  isProjectsPage(): boolean {
    return ['/projects', '/environment', '/projects/create-project', '/create-environment', '/create-account', '/billing', '/users-list', '/support'].some(path =>
      this.currentUrl.includes(path)
    );
    // return this.currentUrl.includes('/project');
  }

  isDashboardPage(): boolean {
    return this.currentUrl.includes('/dashboard');
  }

  shouldShowProjectSwitch(): boolean {
    return true;
  }

  shouldShowPageHeader(): boolean {
    return true;
  }

  ngOnInit(): void {
    this.savedTheme = localStorage.getItem('theme-default') || 'light';
    this.colorMode.set(this.savedTheme);
    this.showBillingCard = this.shouldShowBillingBalanceCard();
    
    this.sidebarService.sidebarToggle$.subscribe((visible) => {
      const sidebarEl = this.sidebarRef.nativeElement;

      if (sidebarEl) {
        if (visible) {
          this.renderer.addClass(sidebarEl, 'show');
          this.renderer.removeClass(sidebarEl, 'hide');
        } else {
          this.renderer.addClass(sidebarEl, 'hide');
          this.renderer.removeClass(sidebarEl, 'show');
        }
      }
    });
    this.sharedService.user$.subscribe((userData: any) => {
      const user = userData;
      this.currentUser = user?.owner
      let baseItems = [...navItems];
      if (environment.production) {
        baseItems = baseItems.filter(item => item.name !== 'Cronjobs');
      }
      if (user?.owner !== 'nimbuz' && this.permissionService.canAdminGlobal()) {
        baseItems.push({ name: 'Users', url: '/users-list', icon: 'bi bi-people-fill' });
      }

      this.navItems = baseItems;
      if (this.showBillingCard && userData && !this.billingCardRequestStarted) {
        this.loadBillingCardData();
        this.startBillingCardPolling();
      }
    });

    this.sharedService.envValueChange$.subscribe(() => {
      this.updateCurrentSelectionNames();
    });
    this.sharedService.projectValueChange$.subscribe(() => {
      this.updateCurrentSelectionNames();
    });
    this.updateCurrentSelectionNames();
  }

  ngOnDestroy(): void {
    this.stopBillingCardPolling();
  }

  updateTitle(): void {
    const currentUrl = this.router.url.split('?')[0];
    const matchedTitle = this.pageHeaders.find((title: any) => title.url === currentUrl);
    if (matchedTitle) {
      this.titleService.setTitle(matchedTitle.title);
      this.pageTitle = matchedTitle.title;
      this.subText = matchedTitle.subText
    } else {
      this.titleService.setTitle('');
      this.pageTitle = '';
    }

    const project = localStorage.getItem('project');
    this.showSwitchProject = !!project && project !== 'undefined';
  }

  public canPerformPageDelete(): boolean {
    const url = this.router.url.split('?')[0];
    const prefRoutes = ['/projects/project-preferences', '/projects/project-preference'];
    const isPref = prefRoutes.some(r => url.startsWith(r));
    if (isPref) {
      return this.permissionService.canAdminGlobal();
    }
    return this.permissionService.canDeleteForCurrentUser(this.getCurrentProjectId(), this.getCurrentEnvId());
  }
  setTheme(event: Event) {
    const color = (event.target as HTMLInputElement).checked ? 'light' : 'dark';
    // this.sharedService.setCookie('theme', color, 10)\
    localStorage.setItem('theme-default', JSON.stringify(color));
    this.colorMode.set(color);
    this.sharedService.emitValueChange(color);
  }
  onPageActionClick(action: string = 'delete') {
    this.layoutActionService.triggerAction(action);
  }
  private isDeploymentInProgress(): boolean {
  const releaseStatus =
    (this.pageActionState?.releaseStatus || '').toUpperCase();

  return (
    releaseStatus === 'BUILDING' ||
    releaseStatus === 'DEPLOYING'
  );
}
  onDeleteClick(event: MouseEvent): void {

  if (
    this.isApplicationDetailsPage() &&
    this.isDeploymentInProgress()
  ) {
    event.preventDefault();
    event.stopPropagation();
    this.toastr.error('Cannot delete while the deployment is in progress');

    return;
  }

  if (!this.canPerformPageDelete()) {
    return;
  }

  this.onPageActionClick('delete');

}
  updateButtonVisibility() {
    const currentUrl = this.router.url;
    this.showPageActionButton = currentUrl.includes('/project-preferences');
  }
  toggleDropdown(source: string, event: MouseEvent) {
    this.openDropdown = source;
  }
  logout() {
    this.authService.logout();
  }
  getItemName(): string {
    return this.selectedItemFromCom?.split(' (')[0] || '';
  }
getItemStatus(): string {
  const match = this.selectedItemFromCom?.match(/\(([^)]+)\)/);
  const status = match ? match[1] : '';
  return status;
}

  isViewToolPage(): boolean {
    return this.router.url.split('?')[0].startsWith('/tools/view-tool');
  }

  isApplicationDetailsPage(): boolean {
    return this.router.url.split('?')[0].startsWith('/applications/application-details');
  }

  isCronjobDetailsPage(): boolean {
    return this.router.url.split('?')[0].startsWith('/cronjobs/cronjob-details');
  }

  goBackToCronjobs(): void {
    this.router.navigate(['/cronjobs']);
  }

  canPerformToolStartStop(): boolean {
    return this.permissionService.canWriteForCurrentUser(this.getCurrentProjectId(), this.getCurrentEnvId());
  }

  canPerformToolEdit(): boolean {
    return this.canPerformToolStartStop() && !this.isCurrentToolStopped();
  }

  getToolEditDisabledTitle(): string {
    return this.isCurrentToolStopped()
      ? 'Stopped tools cannot be edited.'
      : 'You are not authorized to perform this action.';
  }

  canPerformApplicationAction(): boolean {
    return this.permissionService.canWriteForCurrentUser(this.getCurrentProjectId(), this.getCurrentEnvId());
  }

  canPerformApplicationRedeploy(): boolean {
  const applicationStatus = String(
    this.pageActionState?.applicationStatus || ''
  ).trim().toLowerCase();

  const releaseStatus = String(
    this.pageActionState?.releaseStatus || ''
  ).trim().toLowerCase();

  return (
    this.canPerformApplicationAction() &&
    this.pageActionState?.sourceType !== 'file' &&
    applicationStatus !== 'paused' &&
    applicationStatus !== 'stopped' &&
    releaseStatus !== 'building' &&
    releaseStatus !== 'deploying'
  );
}
getApplicationRedeployDisabledTitle(): string {
  const applicationStatus = String(
    this.pageActionState?.applicationStatus || ''
  ).trim().toLowerCase();

  const releaseStatus = String(
    this.pageActionState?.releaseStatus || ''
  ).trim().toLowerCase();

  if (
    releaseStatus === 'building' ||
    releaseStatus === 'deploying'
  ) {
    return 'Release is already in progress. Please wait.';
  }

  if (
    applicationStatus === 'paused' ||
    applicationStatus === 'stopped'
  ) {
    return 'Resume the application to redeploy';
  }

  if (this.pageActionState?.sourceType === 'file') {
   return 'Redeploy is not available for Compressed file uploads.';
  }

  if (!this.canPerformApplicationAction()) {
    return 'You are not authorized to perform this action.';
  }

  return '';
}
  canPerformApplicationPauseResume(): boolean {
    return this.canPerformApplicationAction() && !this.pageActionState?.pauseResumeDisabled;
  }
  canPerformApplicationRestart(): boolean {
  if (!this.canPerformApplicationAction()) {
    return false;
  }

  const applicationStatus = String(
    this.pageActionState?.applicationStatus || ''
  ).trim().toLowerCase();

  const releaseStatus = String(
    this.pageActionState?.releaseStatus || ''
  ).trim().toLowerCase();

  if (
    applicationStatus === 'not available' ||
    applicationStatus === 'stopped'
  ) {
    return false;
  }

  if (
    releaseStatus === 'building' ||
    releaseStatus === 'deploying'
  ) {
    return false;
  }

  return true;
}
getApplicationRestartDisabledTitle(): string {
  const applicationStatus = String(
    this.pageActionState?.applicationStatus || ''
  ).trim().toLowerCase();

  const releaseStatus = String(
    this.pageActionState?.releaseStatus || ''
  ).trim().toLowerCase();

  // Release in progress should take priority
  if (
    releaseStatus === 'building' ||
    releaseStatus === 'deploying'
  ) {
    return 'Release is already in progress. Please wait.';
  }

  if (applicationStatus === 'not available') {
    return 'Restart is not available while the application is not available.';
  }

  if (applicationStatus === 'stopped') {
    return 'Restart is not available while the application is stopped.';
  }

  if (!this.canPerformApplicationAction()) {
    return 'You are not authorized to perform this action.';
  }

  return '';
}
  getToolStartStopLabel(): string {
    const status = this.getItemStatus().toLowerCase();
    return ['stopped', 'stop', 'paused'].includes(status) ? 'Start' : 'Stop';
  }

  getCronjobStartStopLabel(): string {
    return this.getItemStatus().toLowerCase() === 'enabled' ? 'Stop' : 'Start';
  }

  private isCurrentToolStopped(): boolean {
    const status = this.getItemStatus().toLowerCase();
    return ['stopped', 'stop', 'paused'].includes(status);
  }

  getApplicationPauseResumeLabel(): string {
    const status = this.getItemStatus().toLowerCase();
    return status === 'stopped' || status === 'paused' ? 'Resume' : 'Pause';
  }
  get cleanColorMode() {
    const mode = this.colorMode();
    if (typeof mode !== 'string') {
      return mode;
    }
    try {
      return JSON.parse(mode);
    } catch {
      return mode;
    }
  }
  get billingToastCreditLabel(): string {
    if (!this.billingCardLoaded || !this.billingToastData) {
      return '--';
    }
    return this.sharedService.formatMoney(
      this.billingToastData?.availableCredit || 0,
      this.billingToastData?.currency
    );
  }

  private loadBillingCardData(): void {
    if (!this.shouldShowBillingBalanceCard()) {
      this.showBillingCard = false;
      return;
    }

    const token = this.authService.getAccessToken();
    const accountId = localStorage.getItem('accountId');
    if (!token || !accountId) {
      this.billingToastData = null;
      this.billingCardLoaded = true;
      return;
    }

    this.billingCardRequestStarted = true;
    this.pricingService.getAvailableCredits(accountId).subscribe({
      next: (response: any) => {
        if (!response?.success) {
          this.billingToastData = null;
          this.billingCardLoaded = true;
          this.billingCardRequestStarted = false;
          return;
        }

        this.billingToastData = {
         
          
          availableCredit: this.getAmount(response?.data?.credits?.availableCredit ?? response?.data?.total_available_credit)
        };
        this.billingCardLoaded = true;
        this.billingCardRequestStarted = false;
      },
      error: () => {
        this.billingToastData = null;
        this.billingCardLoaded = true;
        this.billingCardRequestStarted = false;
      }
    });
  }

  private startBillingCardPolling(): void {
    if (this.billingCardInterval) return;

    this.billingCardInterval = setInterval(() => {
      if (!this.showBillingCard || !this.shouldShowBillingBalanceCard() || this.billingCardRequestStarted) {
        return;
      }

      this.loadBillingCardData();
    }, 60 * 60 * 1000);
  }

  private stopBillingCardPolling(): void {
    if (!this.billingCardInterval) return;

    clearInterval(this.billingCardInterval);
    this.billingCardInterval = undefined;
  }

  private getAmount(value: any): number {
    const amount = Number(value || 0);
    return Number.isFinite(amount) ? amount : 0;
  }

  private shouldShowBillingBalanceCard(): boolean {
    return localStorage.getItem('isshowBalance') === 'true';
  }

  closeBillingCard() {
    this.isClosing = true;

    setTimeout(() => {
      this.showBillingCard = false;
      this.isClosing = false;
      localStorage.removeItem('isshowBalance');
      this.stopBillingCardPolling();
    }, 300);
  }
}
