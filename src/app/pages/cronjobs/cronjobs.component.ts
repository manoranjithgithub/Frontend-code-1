import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { ColDef } from 'ag-grid-community';
import { Subscription } from 'rxjs';
import { ToastrService } from 'ngx-toastr';
import { SHARED_IMPORTS } from '../../shared/shared-imports';
import { SharedService } from '../../shared/services/shared.service';
import { CronjobsService } from './cronjobs.service';
import { DeploymentsService } from '../deployments/deployment.service';
import { PermissionService } from '../../shared/services/permission.service';

@Component({
    selector: 'app-cronjobs',
    standalone: true,
    imports: [SHARED_IMPORTS],
    templateUrl: './cronjobs.component.html',
    styleUrls: ['./cronjobs.component.scss'],
    providers: [CronjobsService, DeploymentsService]
})
export class CronjobsComponent implements OnInit, OnDestroy {
    tableData: any[] = [];
    initialDataLoaded = false;
    private envSubscription?: Subscription;
    private statusSubscription?: Subscription;
    private statusFallbackTimer?: ReturnType<typeof setTimeout>;
    private togglingIds = new Set<string>();

    columnDefs: ColDef[] = [
        {
            headerName: 'Name',
            field: 'name',
            sortable: true,
            filter: true,
            minWidth: 220,
            tooltipField: 'name',
            onCellClicked: (event: any) => this.goToCronjobDetails(event.data),
        },
        {
            headerName: 'Schedule',
            field: 'schedule',
            sortable: true,
            filter: true,
            minWidth: 200,
            tooltipField: 'schedule',
            cellRenderer: (params: any) => this.renderSchedule(params.data?.schedule),
        },
        {
            headerName: 'Last Run',
            field: 'inferredLastRun',
            sortable: true,
            filter: true,
            minWidth: 190,
            cellClass: 'cronjob-run-time-cell',
            valueGetter: (params: any) => params.data?.inferredLastRunDate || 'Not available',
            cellRenderer: (params: any) => this.renderRunTime(
                params.data?.inferredLastRunDate,
                params.data?.inferredLastRunRelative
            ),
            comparator: (_valueA: any, _valueB: any, nodeA: any, nodeB: any) => {
                const a = Number(nodeA?.data?.inferredLastRunTs || 0);
                const b = Number(nodeB?.data?.inferredLastRunTs || 0);
                return a - b;
            }
        },
        {
            headerName: 'Next Run',
            field: 'inferredNextRun',
            sortable: true,
            filter: true,
            minWidth: 190,
            cellClass: 'cronjob-run-time-cell',
            valueGetter: (params: any) => params.data?.inferredNextRunDate || 'Not available',
            cellRenderer: (params: any) => this.renderRunTime(
                params.data?.inferredNextRunDate,
                params.data?.inferredNextRunRelative
            ),
            comparator: (_valueA: any, _valueB: any, nodeA: any, nodeB: any) => {
                const a = Number(nodeA?.data?.inferredNextRunTs || 0);
                const b = Number(nodeB?.data?.inferredNextRunTs || 0);
                return a - b;
            }
        },
        {
            headerName: 'Enabled/Disabled',
            field: 'cronjobState',
            minWidth: 170,
            flex: 1,
            cellRenderer: (params: any) => {
                const state = String(params.value || 'disabled').toLowerCase();
                const isEnabled = state === 'enabled';
                return `
          <span class="cronjob-state-pill ${isEnabled ? 'is-enabled' : 'is-disabled'}">
            <span class="state-dot"></span>
            <span class="state-label">${isEnabled ? 'Enabled' : 'Disabled'}</span>
          </span>
        `;
            }
        },
        {
            headerName: 'Last Run Status',
            field: 'releaseStatus',
            minWidth: 180,
            flex: 1,
            cellRenderer: (params: any) => {
                const meta = this.sharedService.getStatusMeta(params.value || 'not available');
                return `<span class="${meta.statusClass} text-capitalize"><i class="bi ${meta.icon}"></i> ${meta.label.toLowerCase()}</span>`;
            }
        },
        {
            headerName: 'Action',
            field: 'cronjobAction',
            minWidth: 130,
            maxWidth: 150,
            sortable: false,
            filter: false,
            onCellClicked: (event: any) => {
                const target = event.event?.target as HTMLElement;
                if (!target?.closest('.cronjob-action-btn')) {
                    return;
                }
                this.toggleCronjobState(event.data);
            },
            cellRenderer: (params: any) => {
                const state = String(params.data?.cronjobState || 'disabled').toLowerCase();
                const isEnabled = state === 'enabled';
                const canManage = this.canManageCronjob();
                const isBusy = this.togglingIds.has(params.data?.id);
                const label = isBusy ? 'Updating' : (isEnabled ? 'Stop' : 'Start');
                const iconClass = isBusy
                    ? 'bi-arrow-repeat'
                    : (isEnabled ? 'bi-stop-fill' : 'bi-play-fill');
                const btnClass = isEnabled ? 'is-stop' : 'is-start';
                const disabledReason = !canManage ? 'You are not authorized to perform this action.' : '';
                const disabledAttr = (!canManage || isBusy) ? 'disabled' : '';
                return `
          <button type="button" class="btn btn-sm cronjob-action-btn ${btnClass} ${isBusy ? 'is-busy' : ''}" ${disabledAttr} title="${disabledReason}">
            <i class="bi ${iconClass}"></i>
            <span>${label}</span>
          </button>
        `;
            }
        }
    ];

    constructor(
        private cronjobsService: CronjobsService,
        private deploymentsService: DeploymentsService,
        private sharedService: SharedService,
        private router: Router,
        private toastr: ToastrService,
        public permissionService: PermissionService,
    ) { }

    ngOnInit(): void {
        const env = this.getStoredValue('environment');
        if (env?.id) {
            this.loadCronjobs(env.id);
        } else {
            this.initialDataLoaded = true;
        }

        this.envSubscription = this.sharedService.envValueChange$.subscribe((value: any) => {
            const envId = typeof value === 'string' ? value : value?.id;
            if (!envId) {
                this.tableData = [];
                this.initialDataLoaded = true;
                return;
            }
            this.loadCronjobs(envId);
        });
    }

    goToCreateCronjob() {
        this.router.navigate(['/cronjobs/create-cronjob']);
    }

    goToCronjobDetails(data: any): void {
        this.router.navigate(['/cronjobs/cronjob-details'], {
            queryParams: { id: data?.id },
            state: { row: data }
        });
    }

    private canManageCronjob(): boolean {
        const ids = this.getCurrentIds();
        return this.permissionService.canAdminGlobal() || this.permissionService.canWriteForCurrentUser(ids.projectId, ids.environmentId);
    }

    private toggleCronjobState(row: any): void {
        const cronjobId = row?.id;
        if (!cronjobId || this.togglingIds.has(cronjobId)) return;

        if (!this.canManageCronjob()) {
            this.toastr.warning('You are not authorized to perform this action.');
            return;
        }

        const ids = this.getCurrentIds();
        if (!ids.projectId || !ids.environmentId) {
            this.toastr.error('Project or environment is not selected.');
            return;
        }

        const currentState = String(row?.cronjobState || 'disabled').toLowerCase();
        const action: 'start' | 'stop' = currentState === 'enabled' ? 'stop' : 'start';

        this.togglingIds.add(cronjobId);
        this.tableData = [...this.tableData];

        this.cronjobsService.updateCronjobAction({
            projectId: ids.projectId,
            environmentId: ids.environmentId,
            cronjobId,
            action,
        }).subscribe({
            next: (res: any) => {
                const nextState = String(res?.data?.status || '').toLowerCase();
                const normalized = nextState === 'enabled' || nextState === 'disabled'
                    ? nextState
                    : (action === 'start' ? 'enabled' : 'disabled');

                this.tableData = this.tableData.map((item: any) =>
                    item.id === cronjobId ? { ...item, cronjobState: normalized } : item
                );
                this.toastr.success(`Cronjob ${action === 'start' ? 'started' : 'stopped'} successfully.`);
            },
            error: (err: Error) => {
                this.toastr.error(err?.message || `Failed to ${action} cronjob.`);
            },
            complete: () => {
                this.togglingIds.delete(cronjobId);
                this.tableData = [...this.tableData];
            }
        });
    }

    private loadCronjobs(environmentId: string): void {
        const project = this.getStoredValue('project');
        const projectId = project?.id;

        if (!projectId) {
            this.tableData = [];
            this.initialDataLoaded = true;
            return;
        }

        this.statusSubscription?.unsubscribe();
        if (this.statusFallbackTimer) {
            clearTimeout(this.statusFallbackTimer);
            this.statusFallbackTimer = undefined;
        }
        this.sharedService.show();
        this.initialDataLoaded = false;

        this.cronjobsService.getCronjobs(environmentId, projectId).subscribe({
            next: (res: any) => {
                this.tableData = this.extractCronjobList(res);
                this.initialDataLoaded = true;
                this.sharedService.hide();
                this.loadCronjobStatuses(environmentId);
            },
            error: () => {
                this.tableData = [];
                this.initialDataLoaded = true;
                this.sharedService.hide();
            }
        });
    }

    private loadCronjobStatuses(environmentId: string): void {
        if (!this.tableData.length) {
            return;
        }

        const request = {
            environmentId,
            workloadIds: this.tableData.map((item: any) => item.id).filter(Boolean),
            type: 'cronjob'
        };

        if (!request.workloadIds.length) {
            return;
        }

        this.statusFallbackTimer = setTimeout(() => {
            this.statusSubscription?.unsubscribe();
            this.statusSubscription = undefined;
        }, 10000);

        this.statusSubscription = this.deploymentsService.getDeploymentStatus(request).subscribe({
            next: (statusRes: any) => {
                if (this.statusFallbackTimer) {
                    clearTimeout(this.statusFallbackTimer);
                    this.statusFallbackTimer = undefined;
                }

                const statusMap = new Map<string, string>(
                    (statusRes?.data || [])
                        .filter((item: any) => item?.deploymentId)
                        .map((item: any) => [
                            item.deploymentId,
                            item.status === 'UNKNOWN' ? 'not available' : (item.status || 'not available')
                        ])
                );

                this.tableData = this.tableData.map((item: any) => ({
                    ...item,
                    status: statusMap.get(item.id) ?? item.status ?? 'not available',
                }));
            },
            error: () => {
                if (this.statusFallbackTimer) {
                    clearTimeout(this.statusFallbackTimer);
                    this.statusFallbackTimer = undefined;
                }
            }
        });
    }

    private extractCronjobList(response: any): any[] {
        const raw = response?.data?.cronjobs
            ?? response?.data?.items
            ?? response?.data
            ?? response?.cronjobs
            ?? [];

        if (!Array.isArray(raw)) return [];

        return raw.map((item: any) => {
            try {
                const schedule = item?.schedule || item?.cronExpression || '';
                const inferred = this.inferRunTimes(schedule);

                return {
                    ...item,
                    id: item?.id || item?._id || item?.cronjobId || item?.name,
                    status: item?.status || 'not available',
                    cronjobState: String(item?.status || 'disabled').toLowerCase(),
                    schedule,
                    inferredLastRunDate: this.formatRunDate(inferred.lastRun),
                    inferredLastRunRelative: this.formatRelativeTime(inferred.lastRun),
                    inferredNextRunDate: this.formatRunDate(inferred.nextRun),
                    inferredNextRunRelative: this.formatRelativeTime(inferred.nextRun),
                    inferredLastRunTs: inferred.lastRun?.getTime() || 0,
                    inferredNextRunTs: inferred.nextRun?.getTime() || 0,
                };
            } catch {
                return {
                    ...item,
                    id: item?.id || item?._id || item?.cronjobId || item?.name,
                    status: item?.status || 'not available',
                    cronjobState: String(item?.status || 'disabled').toLowerCase(),
                    schedule: item?.schedule || item?.cronExpression || '',
                    inferredLastRunDate: 'Not available',
                    inferredLastRunRelative: '',
                    inferredNextRunDate: 'Not available',
                    inferredNextRunRelative: '',
                    inferredLastRunTs: 0,
                    inferredNextRunTs: 0,
                };
            }
        });
    }

    private inferRunTimes(schedule: string): { lastRun: Date | null; nextRun: Date | null } {
        try {
            const cron = this.parseCronExpression(schedule);
            if (!cron) {
                return { lastRun: null, nextRun: null };
            }

            const now = new Date();
            now.setSeconds(0, 0);

            return {
                lastRun: this.findOccurrence(cron, now, -1),
                nextRun: this.findOccurrence(cron, now, 1),
            };
        } catch {
            return { lastRun: null, nextRun: null };
        }
    }

    private findOccurrence(cron: ParsedCron, baseTime: Date, direction: 1 | -1): Date | null {
        const cursor = new Date(baseTime);
        cursor.setMinutes(cursor.getMinutes() + direction);

        // Keep search bounded to avoid expensive scans for uncommon schedules.
        const maxMinutes = 90 * 24 * 60;
        for (let i = 0; i < maxMinutes; i++) {
            if (this.matchesCron(cron, cursor)) {
                return new Date(cursor);
            }
            cursor.setMinutes(cursor.getMinutes() + direction);
        }

        return null;
    }

    private matchesCron(cron: ParsedCron, date: Date): boolean {
        const minute = date.getMinutes();
        const hour = date.getHours();
        const dayOfMonth = date.getDate();
        const month = date.getMonth() + 1;
        const dayOfWeek = date.getDay();

        const domMatch = cron.daysOfMonth.has(dayOfMonth);
        const dowMatch = cron.daysOfWeek.has(dayOfWeek);
        let dayMatch = false;

        if (cron.daysOfMonthAny && cron.daysOfWeekAny) {
            dayMatch = true;
        } else if (cron.daysOfMonthAny) {
            dayMatch = dowMatch;
        } else if (cron.daysOfWeekAny) {
            dayMatch = domMatch;
        } else {
            dayMatch = domMatch || dowMatch;
        }

        return cron.minutes.has(minute)
            && cron.hours.has(hour)
            && cron.months.has(month)
            && dayMatch;
    }

    private parseCronExpression(expression: string): ParsedCron | null {
        if (!expression || typeof expression !== 'string') {
            return null;
        }

        const parts = expression.trim().split(/\s+/);
        const normalized = parts.length === 6 ? parts.slice(1) : parts;
        if (normalized.length !== 5) {
            return null;
        }

        const dayOfMonthToken = normalized[2];
        const dayOfWeekToken = normalized[4];

        const minutes = this.parseCronPart(normalized[0], 0, 59);
        const hours = this.parseCronPart(normalized[1], 0, 23);
        const daysOfMonth = this.parseCronPart(dayOfMonthToken, 1, 31);
        const months = this.parseCronPart(normalized[3], 1, 12, false, this.getMonthMap());
        const daysOfWeek = this.parseCronPart(dayOfWeekToken, 0, 6, true, this.getDayOfWeekMap());

        if (!minutes || !hours || !daysOfMonth || !months || !daysOfWeek) {
            return null;
        }

        return {
            minutes,
            hours,
            daysOfMonth,
            months,
            daysOfWeek,
            daysOfMonthAny: dayOfMonthToken === '*' || dayOfMonthToken === '?',
            daysOfWeekAny: dayOfWeekToken === '*' || dayOfWeekToken === '?',
        };
    }

    private parseCronPart(
        part: string,
        min: number,
        max: number,
        normalizeDayOfWeek = false,
        namedValues?: Record<string, number>
    ): Set<number> | null {
        if (part === '?') {
            return this.expandRange(min, max, 1).reduce((set, value) => set.add(value), new Set<number>());
        }

        const values = new Set<number>();
        const sections = part.split(',');

        for (const section of sections) {
            const parsed = this.parseCronSection(section, min, max, normalizeDayOfWeek, namedValues);
            if (!parsed) {
                return null;
            }
            parsed.forEach((value) => values.add(value));
        }

        return values.size ? values : null;
    }

    private parseCronSection(
        section: string,
        min: number,
        max: number,
        normalizeDayOfWeek: boolean,
        namedValues?: Record<string, number>
    ): number[] | null {
        if (section === '*') {
            return this.expandRange(min, max, 1);
        }

        const [base, stepText] = section.split('/');
        const step = stepText ? Number(stepText) : 1;
        if (!Number.isInteger(step) || step <= 0) {
            return null;
        }

        let start = min;
        let end = max;

        if (base && base !== '*') {
            if (base.includes('-')) {
                const [startText, endText] = base.split('-');
                start = this.parseCronToken(startText, namedValues);
                end = this.parseCronToken(endText, namedValues);
            } else {
                const fixed = this.parseCronToken(base, namedValues);
                if (!Number.isInteger(fixed)) {
                    return null;
                }
                start = fixed;
                end = fixed;
            }
        }

        if (!Number.isInteger(start) || !Number.isInteger(end) || start < min || end > max || start > end) {
            return null;
        }

        return this.expandRange(start, end, step).map((value) => {
            if (normalizeDayOfWeek && value === 7) {
                return 0;
            }
            return value;
        });
    }

    private expandRange(start: number, end: number, step: number): number[] {
        const values: number[] = [];
        for (let value = start; value <= end; value += step) {
            values.push(value);
        }
        return values;
    }

    private parseCronToken(token: string, namedValues?: Record<string, number>): number {
        const cleaned = String(token || '').trim();
        if (!cleaned) return NaN;

        const upper = cleaned.toUpperCase();
        if (namedValues && upper in namedValues) {
            return namedValues[upper];
        }

        return Number(cleaned);
    }

    private getMonthMap(): Record<string, number> {
        return {
            JAN: 1,
            FEB: 2,
            MAR: 3,
            APR: 4,
            MAY: 5,
            JUN: 6,
            JUL: 7,
            AUG: 8,
            SEP: 9,
            OCT: 10,
            NOV: 11,
            DEC: 12,
        };
    }

    private getDayOfWeekMap(): Record<string, number> {
        return {
            SUN: 0,
            MON: 1,
            TUE: 2,
            WED: 3,
            THU: 4,
            FRI: 5,
            SAT: 6,
        };
    }

    private renderSchedule(schedule: string): string {
        const expression = this.escapeHtml(schedule || 'Not available');
        const label = this.escapeHtml(this.describeSchedule(schedule));

        return `
          <div class="cronjob-schedule-cell" title="${expression}">
            <span class="cronjob-cell-primary"><i class="bi bi-clock"></i>${label}</span>
            <span class="cronjob-cell-secondary">${expression}</span>
          </div>
        `;
    }

    private renderRunTime(date: string, relative: string): string {
        if (!date || date === 'Not available') {
            return '<span class="cronjob-time-unavailable">Not available</span>';
        }

        return `
          <div class="cronjob-run-time">
            <span class="cronjob-cell-primary">${this.escapeHtml(date)}</span>
            <span class="cronjob-cell-secondary">${this.escapeHtml(relative)}</span>
          </div>
        `;
    }

    private describeSchedule(schedule: string): string {
        const parts = String(schedule || '').trim().split(/\s+/);
        const normalized = parts.length === 6 ? parts.slice(1) : parts;

        if (normalized.length !== 5) return 'Custom schedule';

        const [minutes, hours, dayOfMonth, month, dayOfWeek] = normalized;
        if (minutes.startsWith('*/') && hours === '*' && dayOfMonth === '*' && month === '*' && dayOfWeek === '*') {
            return `Every ${minutes.slice(2)} minutes`;
        }
        if (minutes === '0' && hours.startsWith('*/') && dayOfMonth === '*' && month === '*' && dayOfWeek === '*') {
            return `Every ${hours.slice(2)} hours`;
        }
        if (minutes === '0' && hours === '*' && dayOfMonth === '*' && month === '*' && dayOfWeek === '*') {
            return 'Every hour';
        }
        if (minutes === '0' && hours === '0' && dayOfMonth === '*' && month === '*' && dayOfWeek === '*') {
            return 'Every day';
        }

        return 'Custom schedule';
    }

    private formatRunDate(value: Date | null): string {
        if (!value) {
            return 'Not available';
        }

        return value.toLocaleString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
        });
    }

    private formatRelativeTime(value: Date | null): string {
        if (!value) return '';

        const msDiff = value.getTime() - Date.now();
        const absMinutes = Math.round(Math.abs(msDiff) / 60000);
        return this.toRelativeLabel(absMinutes, msDiff >= 0);
    }

    private escapeHtml(value: string): string {
        return String(value).replace(/[&<>'"]/g, (character) => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;',
        }[character] || character));
    }

    private toRelativeLabel(totalMinutes: number, future: boolean): string {
        if (totalMinutes < 1) {
            return future ? 'in less than a minute' : 'less than a minute ago';
        }

        const days = Math.floor(totalMinutes / (24 * 60));
        const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
        const minutes = totalMinutes % 60;

        const segments: string[] = [];
        if (days) segments.push(`${days}d`);
        if (hours) segments.push(`${hours}h`);
        if (minutes && segments.length < 2) segments.push(`${minutes}m`);

        const value = segments.slice(0, 2).join(' ');
        return future ? `in ${value}` : `${value} ago`;
    }

    private getCurrentIds(): { projectId?: string; environmentId?: string } {
        const project = this.getStoredValue('project');
        const environment = this.getStoredValue('environment');
        return {
            projectId: project?.id,
            environmentId: environment?.id,
        };
    }

    private getStoredValue(key: 'project' | 'environment'): any {
        const stored = localStorage.getItem(key);
        if (!stored || stored === 'undefined') return null;
        try {
            return JSON.parse(stored);
        } catch {
            return null;
        }
    }

    ngOnDestroy(): void {
        this.envSubscription?.unsubscribe();
        this.statusSubscription?.unsubscribe();
        if (this.statusFallbackTimer) {
            clearTimeout(this.statusFallbackTimer);
        }
    }
}

type ParsedCron = {
    minutes: Set<number>;
    hours: Set<number>;
    daysOfMonth: Set<number>;
    months: Set<number>;
    daysOfWeek: Set<number>;
    daysOfMonthAny: boolean;
    daysOfWeekAny: boolean;
};
