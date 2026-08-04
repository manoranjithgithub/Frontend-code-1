import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CronjobsService } from '../cronjobs.service';
import { SharedService } from '../../../shared/services/shared.service';
import { ToastrService } from 'ngx-toastr';
import { Subject, takeUntil } from 'rxjs';
import { LayoutActionService } from '../../../shared/services/layout-action.service';
import { PermissionService } from '../../../shared/services/permission.service';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ConfirmationModalComponent } from '../../../shared/components/modal/confirmation-modal/confirmation-modal.component';

@Component({
    selector: 'app-cronjob-details',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './cronjob-details.component.html',
    styleUrls: ['./cronjob-details.component.scss'],
    providers: [CronjobsService]
})
export class CronjobDetailsComponent implements OnInit, OnDestroy {
    cronjob: any = null;
    loading = false;
    runEntries: CronjobRunEntry[] = [];
    private destroy$ = new Subject<void>();

    constructor(
        private route: ActivatedRoute,
        private router: Router,
        private cronjobsService: CronjobsService,
        private sharedService: SharedService,
        private toastr: ToastrService,
        private layoutActionService: LayoutActionService,
        private permissionService: PermissionService,
        private modalService: NgbModal
    ) { }

    ngOnInit(): void {
        this.layoutActionService.actionClick$
            .pipe(takeUntil(this.destroy$))
            .subscribe((action) => {
                if (action === 'startStop') {
                    this.toggleCronjobState();
                } else if (action === 'delete') {
                    this.deleteCronjob();
                }
            });

        const navState = history.state?.row;
        if (navState?.id) {
            this.setCronjob(navState);
        }

        this.route.queryParams.subscribe((params) => {
            const id = params['id'];
            if (!id) {
                this.toastr.error('Cronjob id is missing.');
                this.goBack();
                return;
            }

            // Always refresh from API so executions/status are not stale from navigation state.
            this.loadCronjobById(String(id));
        });
    }

    goBack(): void {
        this.router.navigate(['/cronjobs']);
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
        this.layoutActionService.clearExtraTitle();
    }

    getStatusMeta(status: string) {
        return this.sharedService.getStatusMeta(status || 'not available');
    }

    private loadCronjobById(id: string): void {
        const project = this.getStoredValue('project');
        const environment = this.getStoredValue('environment');

        if (!project?.id || !environment?.id) {
            this.toastr.error('Please select a project and environment.');
            this.goBack();
            return;
        }

        this.loading = true;

        this.cronjobsService.getCronjobs(environment.id, project.id).subscribe({
            next: (res: any) => {
                const list = this.extractCronjobList(res);
                const selectedCronjob = list.find((item: any) => String(item.id) === String(id));

                if (!selectedCronjob) {
                    this.toastr.error('Cronjob not found.');
                    this.goBack();
                    return;
                }

                this.setCronjob(selectedCronjob);

                this.cronjobsService.getCronjobExecutions(
                    environment.id,
                    project.id,
                    String(selectedCronjob.id || id),
                    selectedCronjob?.name
                ).subscribe({
                    next: (executionsRes: any) => {
                        const executions = this.extractExecutionList(executionsRes);
                        if (!this.cronjob) return;
                        this.cronjob.executions = executions;
                        this.runEntries = executions.length
                            ? this.buildRunEntriesFromExecutions(this.cronjob)
                            : this.buildRunEntries(this.cronjob);
                    },
                    error: (err: Error) => {
                        this.toastr.error(err?.message || 'Failed to load cronjob executions.');
                    }
                });

            },
            error: (err: Error) => {
                this.toastr.error(err?.message || 'Failed to load cronjob details.');
                this.goBack();
            },
            complete: () => {
                this.loading = false;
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

        return raw.map((item: any) => ({
            ...item,
            id: item?.id || item?._id || item?.cronjobId || item?.name,
            cronjobState: String(item?.status || 'disabled').toLowerCase(),
            schedule: item?.schedule || item?.cronExpression || '',
        }));
    }

    private setCronjob(cronjob: any): void {
        this.cronjob = cronjob;
        if (!Array.isArray(cronjob.executions) || !cronjob.executions.length) {
            this.runEntries = this.buildRunEntries(cronjob);
        } else {
            this.runEntries = this.buildRunEntriesFromExecutions(cronjob);
        }
        this.layoutActionService.setExtraTitle(`${cronjob.name || '-'} (${cronjob.cronjobState || 'disabled'})`);
    }

    private extractExecutionList(response: any): any[] {
        const raw = response?.data?.records
            ?? response?.data?.executions
            ?? response?.data?.items
            ?? response?.executions
            ?? response?.items
            ?? response?.data
            ?? [];

        return Array.isArray(raw) ? raw : [];
    }

    private buildRunEntriesFromExecutions(cronjob: any): CronjobRunEntry[] {
        if (!cronjob?.executions || !Array.isArray(cronjob.executions)) {
            return [];
        }

        const toDate = (exec: any): Date | null => {
            const raw = String(exec?.startedAt || '').trim();
            if (!raw) return null;

            const parsed = new Date(raw);
            if (Number.isFinite(parsed.getTime())) {
                return parsed;
            }

            // Handle timestamps like "YYYY-MM-DD HH:mm:ss" by normalizing to ISO.
            const isoLike = raw.includes(' ') ? raw.replace(' ', 'T') : raw;
            const parsedIsoLike = new Date(isoLike);
            return Number.isFinite(parsedIsoLike.getTime()) ? parsedIsoLike : null;
        };

        const toTimestamp = (exec: any): number => {
            const date = toDate(exec);
            if (!date) return Number.NEGATIVE_INFINITY;
            const value = date.getTime();
            return Number.isFinite(value) ? value : Number.NEGATIVE_INFINITY;
        };

        const toExecutionStatus = (exec: any): string => {
            return String(exec?.status ?? exec?.state ?? exec?.result ?? 'not available').toLowerCase();
        };

        const sortedExecutions = [...cronjob.executions].sort((a: any, b: any) => {
            const timeA = toTimestamp(a);
            const timeB = toTimestamp(b);
            if (timeA === timeB) {
                const idA = String(a?.id || a?._id || '');
                const idB = String(b?.id || b?._id || '');
                return idB.localeCompare(idA);
            }
            return timeB > timeA ? 1 : -1;
        });

        const latestExecutions = sortedExecutions.slice(0, 10);

        const historyEntries = latestExecutions.map((exec: any, index: number): CronjobRunEntry => ({
            type: 'last',
            label: `Run #${index + 1}`,
            time: toDate(exec),
            displayTime: this.formatHumanReadableTime(toDate(exec)),
            status: toExecutionStatus(exec),
            statusLabel: this.toStatusLabel(toExecutionStatus(exec)),
            logUrl: exec.logUrl || cronjob?.logUrl
        }));

        return [...this.buildUpcomingEntries(cronjob), ...historyEntries];
    }

    private toggleCronjobState(): void {
        const project = this.getStoredValue('project');
        const environment = this.getStoredValue('environment');
        const cronjobId = this.cronjob?.id;

        if (!cronjobId || !project?.id || !environment?.id) {
            this.toastr.error('Cronjob, project, or environment is missing.');
            return;
        }

        if (!this.permissionService.canAdminGlobal()
            && !this.permissionService.canWriteForCurrentUser(project.id, environment.id)) {
            this.toastr.warning('You are not authorized to perform this action.');
            return;
        }

        const action: 'start' | 'stop' = this.cronjob.cronjobState === 'enabled' ? 'stop' : 'start';
        this.cronjobsService.updateCronjobAction({
            projectId: project.id,
            environmentId: environment.id,
            cronjobId,
            action,
        }).subscribe({
            next: (res: any) => {
                const state = String(res?.data?.status || '').toLowerCase();
                this.cronjob.cronjobState = state === 'enabled' || state === 'disabled'
                    ? state
                    : (action === 'start' ? 'enabled' : 'disabled');
                this.layoutActionService.setExtraTitle(`${this.cronjob.name || '-'} (${this.cronjob.cronjobState})`);
                this.toastr.success(`Cronjob ${action === 'start' ? 'started' : 'stopped'} successfully.`);
            },
            error: (err: Error) => {
                this.toastr.error(err?.message || `Failed to ${action} cronjob.`);
            }
        });
    }

    private deleteCronjob(): void {
        const project = this.getStoredValue('project');
        const environment = this.getStoredValue('environment');
        const cronjobId = this.cronjob?.id;

        if (!cronjobId || !project?.id || !environment?.id) {
            this.toastr.error('Cronjob, project, or environment is missing.');
            return;
        }

        if (!this.permissionService.canDeleteForCurrentUser(project.id, environment.id)) {
            this.toastr.warning('You are not authorized to perform this action.');
            return;
        }

        const modalRef = this.modalService.open(ConfirmationModalComponent);
        modalRef.componentInstance.selectedItem = 'Cronjob';
        modalRef.componentInstance.message = 'Are you sure you want to delete this Cronjob?';
        modalRef.componentInstance.requireConfirmation = true;
        modalRef.componentInstance.confirmationWord = this.cronjob.name || 'the Cronjob';

        modalRef.result.then((confirmed: boolean) => {
            if (!confirmed) return;

            this.cronjobsService.deleteCronjob(cronjobId, environment.id, project.id).subscribe({
                next: () => {
                    this.toastr.success('Cronjob deleted successfully.');
                    this.goBack();
                },
                error: (err: Error) => {
                    this.toastr.error(err?.message || 'Failed to delete Cronjob.');
                }
            });
        }).catch(() => undefined);
    }

    viewRunLogs(run: CronjobRunEntry): void {
        const rawLink = run.logUrl || this.cronjob?.logsUrl || this.cronjob?.logUrl;
        if (!rawLink) {
            this.toastr.info('Logs are not available for this run yet.');
            return;
        }

        const runAt = run.time ? run.time.toISOString() : '';
        const separator = rawLink.includes('?') ? '&' : '?';
        const target = `${rawLink}${separator}runAt=${encodeURIComponent(runAt)}&runType=${run.type}`;
        window.open(target, '_blank');
    }

    getRunStatusClass(run: CronjobRunEntry): string {
        const normalized = String(run.status || '').toLowerCase();

        if (normalized === 'scheduled') return 'is-scheduled';
        if (normalized === 'disabled') return 'is-disabled';
        if (['success', 'succeeded', 'completed'].includes(normalized)) return 'is-success';
        if (['failed', 'error', 'cancelled'].includes(normalized)) return 'is-failed';
        if (['running', 'in_progress', 'pending'].includes(normalized)) return 'is-running';
        return 'is-unknown';
    }

    private buildRunEntries(cronjob: any): CronjobRunEntry[] {
        const schedule = cronjob?.schedule || cronjob?.cronExpression || '';
        const now = new Date();
        now.setSeconds(0, 0);

        const cron = this.parseCronExpression(schedule);
        const lastRun = cron ? this.findOccurrence(cron, now, -1) : null;
        const upcomingRuns = cron ? this.findNextOccurrences(cron, now, 3) : [];

        const lastStatus = cronjob?.releaseStatus || cronjob?.status || 'not available';
        const entries: CronjobRunEntry[] = [
            {
                type: 'last',
                label: 'Last Run',
                time: lastRun,
                displayTime: this.formatHumanReadableTime(lastRun),
                status: String(lastStatus || 'not available').toLowerCase(),
                statusLabel: this.toStatusLabel(lastStatus),
                logUrl: cronjob?.lastRunLogUrl || cronjob?.logsUrl || cronjob?.logUrl,
            },
        ];

        return [...this.buildUpcomingEntries(cronjob), ...entries];
    }

    private buildUpcomingEntries(cronjob: any): CronjobRunEntry[] {
        const schedule = cronjob?.schedule || cronjob?.cronExpression || '';
        const isEnabled = String(cronjob?.cronjobState || cronjob?.status || '').toLowerCase() === 'enabled';
        const now = new Date();
        now.setSeconds(0, 0);

        const cron = this.parseCronExpression(schedule);
        const upcomingRuns = cron ? this.findNextOccurrences(cron, now, 3) : [];

        const entries: CronjobRunEntry[] = [];
        for (let i = 0; i < 3; i++) {
            const time = upcomingRuns[i] || null;
            const status = isEnabled ? 'scheduled' : 'disabled';

            entries.push({
                type: 'upcoming',
                label: `Upcoming #${i + 1}`,
                time,
                displayTime: this.formatHumanReadableTime(time),
                status,
                statusLabel: this.toStatusLabel(status),
                logUrl: cronjob?.upcomingRunLogUrl || cronjob?.logsUrl || cronjob?.logUrl,
            });
        }

        return entries;
    }

    private findNextOccurrences(cron: ParsedCron, baseTime: Date, count: number): Date[] {
        const occurrences: Date[] = [];
        let cursor = new Date(baseTime);

        for (let i = 0; i < count; i++) {
            const next = this.findOccurrence(cron, cursor, 1);
            if (!next) break;
            occurrences.push(next);
            cursor = new Date(next);
            cursor.setMinutes(cursor.getMinutes() + 1);
        }

        return occurrences;
    }

    private findOccurrence(cron: ParsedCron, baseTime: Date, direction: 1 | -1): Date | null {
        const cursor = new Date(baseTime);
        cursor.setMinutes(cursor.getMinutes() + direction);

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

    private formatHumanReadableTime(value: Date | null): string {
        if (!value) {
            return 'Not available';
        }

        const now = new Date();
        const msDiff = value.getTime() - now.getTime();
        const absMs = Math.abs(msDiff);
        const absMinutes = Math.round(absMs / 60000);
        const relative = this.toRelativeLabel(absMinutes, msDiff >= 0);

        const absolute = value.toLocaleString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
        });

        return `${absolute} (${relative})`;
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

    private toStatusLabel(status: string): string {
        const value = String(status || 'not available').replace(/_/g, ' ').trim();
        if (!value) return 'Not available';
        return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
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

type CronjobRunEntry = {
    type: 'last' | 'upcoming';
    label: string;
    time: Date | null;
    displayTime: string;
    status: string;
    statusLabel: string;
    logUrl?: string;
};
