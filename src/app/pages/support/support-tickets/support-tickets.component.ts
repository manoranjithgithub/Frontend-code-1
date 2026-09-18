import { Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { Location } from '@angular/common';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { SHARED_IMPORTS } from '../../../shared/shared-imports';
import {
    SUPPORT_ATTACHMENT_LIMITS,
    SupportArticleAttachment,
    SupportAttachmentInput,
    SupportService,
    SupportThreadArticle,
    SupportTicket,
    SupportTicketsAll,
} from '../support.service';
import { SUPPORT_ACCEPT_EXTENSIONS, addSupportFiles, formatFileSize, readSupportAttachments } from '../support-attachments';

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
    private textCache = new Map<string, string>();

    @ViewChild('threadScroll') threadScroll?: ElementRef<HTMLElement>;

    readonly limits = SUPPORT_ATTACHMENT_LIMITS;
    readonly acceptExtensions = SUPPORT_ACCEPT_EXTENSIONS;
    readonly formatSize = formatFileSize;
    replyText = '';
    replyFiles: File[] = [];
    replyError = '';
    sendingReply = false;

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
        if (ticket?.id !== this.selectedTicket?.id) {
            this.resetReply();
        }
        this.selectedTicket = ticket;
        this.preloadPreviews(ticket);
        this.scrollThreadToEnd();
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

    isClosed(ticket: SupportTicket): boolean {
        const state = (ticket.state || '').toLowerCase();
        return state === 'closed' || state === 'pending close';
    }

    canReply(ticket: SupportTicket): boolean {
        return (ticket.state || '').toLowerCase() !== 'merged';
    }

    onReplyFilesSelected(event: Event): void {
        const input = event.target as HTMLInputElement;
        const selected = Array.from(input.files || []);
        input.value = '';
        const { files, error } = addSupportFiles(this.replyFiles, selected);
        this.replyFiles = files;
        this.replyError = error;
    }

    removeReplyFile(index: number): void {
        this.replyFiles.splice(index, 1);
        this.replyError = '';
    }

    async sendReply(ticket: SupportTicket): Promise<void> {
        const message = this.replyText.trim();
        if (this.sendingReply) {
            return;
        }
        if (!message) {
            this.replyError = 'Please enter a message.';
            return;
        }

        this.sendingReply = true;
        this.replyError = '';
        let attachments: SupportAttachmentInput[] = [];
        try {
            attachments = await readSupportAttachments(this.replyFiles);
        } catch {
            this.sendingReply = false;
            this.toastr.error('Unable to read the attached files.');
            return;
        }

        this.supportService.replyToTicket(ticket.id, message, attachments).subscribe({
            next: (res) => {
                this.sendingReply = false;
                this.resetReply();
                this.toastr.success(res?.data?.reopened ? 'Reply sent. The ticket has been reopened.' : 'Reply sent.');
                this.loadTickets(ticket.id);
            },
            error: (err: Error) => {
                this.sendingReply = false;
                this.replyError = err?.message || 'Unable to send the reply.';
            },
        });
    }

    private resetReply(): void {
        this.replyText = '';
        this.replyFiles = [];
        this.replyError = '';
    }

    priorityClass(priorityId: number): string {
        return priorityId === 3 ? 'priority-high' : priorityId === 1 ? 'priority-low' : 'priority-normal';
    }

    /** Plain-text snippet of the latest message for the ticket list. */
    lastPreview(ticket: SupportTicket): string {
        const list = this.articles(ticket);
        const last = list[list.length - 1];
        if (!last) {
            return '';
        }
        const text = this.toText(last.body);
        const prefix = this.isCustomerMessage(last) ? 'You: ' : 'Support: ';
        return text ? prefix + text : (this.attachments(last).length ? `${prefix}Sent an attachment` : '');
    }

    /** True when this message starts a new calendar day, to render a date separator. */
    isNewDay(list: SupportThreadArticle[], index: number): boolean {
        if (index === 0) {
            return true;
        }
        const day = (a: SupportThreadArticle) => new Date(a.createdAt || 0).toDateString();
        return day(list[index]) !== day(list[index - 1]);
    }

    authorName(article: SupportThreadArticle): string {
        return this.isCustomerMessage(article) ? 'You' : (article.from || 'Nimbuz Support');
    }

    initials(article: SupportThreadArticle): string {
        if (this.isCustomerMessage(article)) {
            return 'You';
        }
        const parts = (article.from || 'Nimbuz Support').trim().split(/\s+/);
        return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase();
    }

    private toText(html: string): string {
        const key = html || '';
        let text = this.textCache.get(key);
        if (text === undefined) {
            // DOMParser builds an inert document, so markup in the body is never executed or fetched.
            const doc = new DOMParser().parseFromString(key, 'text/html');
            text = (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
            this.textCache.set(key, text);
        }
        return text;
    }

    private scrollThreadToEnd(): void {
        setTimeout(() => {
            const el = this.threadScroll?.nativeElement;
            if (el) {
                el.scrollTop = el.scrollHeight;
            }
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
            this.scrollThreadToEnd();
            return;
        }

        if (!this.data[this.activeTab].tickets.length && this.data.close.tickets.length) {
            this.activeTab = 'close';
        }
        this.selectTicket(this.data[this.activeTab].tickets[0] ?? null);
    }
}
