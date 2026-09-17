import { Component, OnDestroy, OnInit } from '@angular/core';
import { Location } from '@angular/common';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { SHARED_IMPORTS } from '../../../shared/shared-imports';
import { SupportArticleAttachment, SupportService, SupportThreadArticle, SupportTicket, SupportTicketsAll } from '../support.service';

type TicketTab = 'reopen' | 'close';

const PRIORITY_LABELS: Record<number, string> = { 1: 'Low', 2: 'Normal', 3: 'High' };

@Component({
    selector: 'app-support-tickets',
    standalone: true,
    imports: [SHARED_IMPORTS],
    templateUrl: './support-tickets.component.html',
    styleUrls: ['./support-tickets.component.scss'],
    providers: [SupportService],
})
export class SupportTicketsComponent implements OnInit, OnDestroy {
    loading = false;
    loadError = '';
    activeTab: TicketTab = 'reopen';
    searchTerm = '';
    data: SupportTicketsAll = { status: 'all', reopen: { count: 0, tickets: [] }, close: { count: 0, tickets: [] } };
    selectedTicket: SupportTicket | null = null;
    previews: Record<number, SafeUrl> = {};
    downloading = new Set<number>();
    private objectUrls: string[] = [];

    constructor(
        private supportService: SupportService,
        private toastr: ToastrService,
        private route: ActivatedRoute,
        private router: Router,
        private location: Location,
        private sanitizer: DomSanitizer,
    ) { }

    ngOnDestroy(): void {
        this.objectUrls.forEach((url) => URL.revokeObjectURL(url));
    }

    ngOnInit(): void {
        this.loadTickets(Number(this.route.snapshot.queryParamMap.get('ticket')) || null);
    }

    get visibleTickets(): SupportTicket[] {
        const term = this.searchTerm.trim().toLowerCase();
        const tickets = this.data[this.activeTab].tickets;
        if (!term) {
            return tickets;
        }
        return tickets.filter((t) => t.title?.toLowerCase().includes(term) || t.number?.includes(term));
    }

    loadTickets(selectId: number | null = this.selectedTicket?.id ?? null): void {
        this.loading = true;
        this.loadError = '';
        this.supportService.getTickets().subscribe({
            next: (data) => {
                this.data = data;
                this.loading = false;
                this.restoreSelection(selectId);
            },
            error: (err: Error) => {
                this.loading = false;
                this.loadError = err?.message || 'Unable to load tickets.';
                this.toastr.error(this.loadError);
            },
        });
    }

    setTab(tab: TicketTab): void {
        this.activeTab = tab;
        if (!this.data[tab].tickets.some((t) => t.id === this.selectedTicket?.id)) {
            this.selectTicket(this.data[tab].tickets[0] ?? null);
        }
    }

    selectTicket(ticket: SupportTicket | null): void {
        this.selectedTicket = ticket;
        this.preloadPreviews(ticket);
        // Sync the URL without a router navigation: AuthInterceptor keeps the global
        // loader visible if a navigation starts while a request is finishing.
        const path = this.router.url.split('?')[0];
        this.location.replaceState(path, ticket ? `ticket=${ticket.id}` : '');
    }

    createTicket(): void {
        this.router.navigate(['/support/create-ticket']);
    }

    priorityLabel(priorityId: number): string {
        return PRIORITY_LABELS[priorityId] || '-';
    }

    stateClass(state?: string | null): string {
        const value = (state || '').toLowerCase();
        if (value === 'new') {
            return 'state-new';
        }
        if (value === 'open') {
            return 'state-open';
        }
        if (value.startsWith('pending')) {
            return 'state-pending';
        }
        if (value === 'closed' || value === 'merged' || value === 'removed') {
            return 'state-closed';
        }
        return 'state-default';
    }

    articles(ticket: SupportTicket): SupportThreadArticle[] {
        return [...(ticket.thread?.articles || [])].sort(
            (a, b) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime()
        );
    }

    attachments(article: SupportThreadArticle): SupportArticleAttachment[] {
        return article.attachments || [];
    }

    isImage(attachment: SupportArticleAttachment): boolean {
        return (attachment.mimeType || '').startsWith('image/');
    }

    formatSize(bytes: number): string {
        if (bytes < 1024) {
            return `${bytes} B`;
        }
        if (bytes < 1024 * 1024) {
            return `${(bytes / 1024).toFixed(1)} KB`;
        }
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    }

    private preloadPreviews(ticket: SupportTicket | null): void {
        (ticket?.thread?.articles || []).forEach((article) =>
            this.attachments(article).filter((a) => this.isImage(a)).forEach((a) => this.loadPreview(a))
        );
    }

    /** Image previews need the bearer token, so the blob is loaded and shown from an object URL. */
    loadPreview(attachment: SupportArticleAttachment): void {
        if (!this.isImage(attachment) || this.previews[attachment.id]) {
            return;
        }
        this.supportService.getAttachment(attachment, 'inline').subscribe({
            next: (blob) => {
                const url = URL.createObjectURL(blob);
                this.objectUrls.push(url);
                this.previews[attachment.id] = this.sanitizer.bypassSecurityTrustUrl(url);
            },
            error: () => { /* fall back to the file chip */ },
        });
    }

    downloadAttachment(attachment: SupportArticleAttachment): void {
        if (this.downloading.has(attachment.id)) {
            return;
        }
        this.downloading.add(attachment.id);
        this.supportService.getAttachment(attachment, 'attachment').subscribe({
            next: (blob) => {
                this.downloading.delete(attachment.id);
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = attachment.filename;
                link.click();
                setTimeout(() => URL.revokeObjectURL(url), 10000);
            },
            error: (err: Error) => {
                this.downloading.delete(attachment.id);
                this.toastr.error(err?.message || 'Unable to download the attachment.');
            },
        });
    }

    isCustomerMessage(article: SupportThreadArticle): boolean {
        return (article.sender || '').toLowerCase() === 'customer';
    }

    trackById(_: number, item: { id: number }): number {
        return item.id;
    }

    private restoreSelection(selectId: number | null): void {
        const inOpen = this.data.reopen.tickets.find((t) => t.id === selectId);
        const inClosed = this.data.close.tickets.find((t) => t.id === selectId);

        if (inOpen || inClosed) {
            this.activeTab = inOpen ? 'reopen' : 'close';
            this.selectedTicket = (inOpen || inClosed)!;
            this.preloadPreviews(this.selectedTicket);
            return;
        }

        if (!this.data[this.activeTab].tickets.length && this.data.close.tickets.length) {
            this.activeTab = 'close';
        }
        this.selectTicket(this.data[this.activeTab].tickets[0] ?? null);
    }
}
