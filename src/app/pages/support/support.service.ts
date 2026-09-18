import { Injectable } from '@angular/core';
import { HttpClient, HttpContext, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { catchError, map } from 'rxjs/operators';
import { Observable, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SKIP_LOADER } from '../../core/services/auth.interceptor';

export type SupportTicketStatusFilter = 'reopen' | 'close' | 'all';
export type SupportGroup = 'Users' | 'Technical' | 'Account & Access' | 'Feature Requests' | 'General';
export type SupportPriority = '1 low' | '2 normal' | '3 high';

export const SUPPORT_GROUPS: SupportGroup[] = ['Users', 'Technical', 'Account & Access', 'Feature Requests', 'General'];
export const SUPPORT_PRIORITIES: { value: SupportPriority; label: string }[] = [
    { value: '1 low', label: 'Low' },
    { value: '2 normal', label: 'Normal' },
    { value: '3 high', label: 'High' },
];

export const SUPPORT_ATTACHMENT_LIMITS = {
    maxFiles: 5,
    maxFileBytes: 10 * 1024 * 1024,
    maxTotalBytes: 20 * 1024 * 1024,
    allowedExtensions: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'pdf', 'txt', 'log', 'csv', 'json', 'doc', 'docx', 'xls', 'xlsx', 'zip'],
};

export interface SupportArticleAttachment {
    id: number;
    filename: string;
    mimeType: string;
    size: number;
    /** Path on the API that streams the file, e.g. /user/v1/support/tickets/9/articles/10/attachments/3 */
    downloadUrl: string;
}

export interface SupportThreadArticle {
    id: number;
    ticketId: number | null;
    sender: string | null;
    type: string | null;
    subject: string | null;
    body: string;
    attachments?: SupportArticleAttachment[];
    internal: boolean;
    from: string | null;
    to: string | null;
    cc: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    createdById: number | null;
}

export interface SupportTicketThread {
    totalMessages: number;
    agentReplyCount: number;
    lastMessageAt?: string | null;
    lastAgentReplyAt?: string | null;
    lastAgentReply?: SupportThreadArticle | null;
    articles: SupportThreadArticle[];
}

export interface SupportTicket {
    id: number;
    number: string;
    title: string;
    stateId: number;
    state?: string | null;
    priorityId: number;
    groupId: number;
    organizationId?: number | null;
    customerId: number;
    createdAt: string;
    updatedAt: string;
    thread?: SupportTicketThread;
}

export interface SupportTicketGroup {
    count: number;
    tickets: SupportTicket[];
}

export interface SupportTicketsAll {
    status: 'all';
    reopen: SupportTicketGroup;
    close: SupportTicketGroup;
}

export interface SupportAttachmentInput {
    filename: string;
    data: string;
    mimeType?: string;
}

export interface SupportReplyResponse {
    status: string;
    message: string;
    data: {
        ticket: SupportTicket;
        article?: SupportThreadArticle;
        /** True when replying reopened a closed / pending close ticket. */
        reopened?: boolean;
    };
}

export interface SupportCreateTicketRequest {
    subject: string;
    description: string;
    group: SupportGroup;
    priority: SupportPriority;
    attachments?: SupportAttachmentInput[];
}

// Provided at component level so requests go through AuthInterceptor
// (root-provided HttpClient does not run DI interceptors in this app).
@Injectable()
export class SupportService {
    private ticketsUrl = `${environment.usermanagementBaseUrl}/support/tickets`;

    constructor(private http: HttpClient) { }

    getTickets(includeThread = true, threadLimit = 20): Observable<SupportTicketsAll> {
        const params = new HttpParams()
            .set('status', 'all')
            .set('includeThread', String(includeThread))
            .set('threadLimit', String(threadLimit));

        return this.http
            .get<{ data: SupportTicketsAll }>(this.ticketsUrl, { params })
            .pipe(
                map((res) => ({
                    status: 'all' as const,
                    reopen: res?.data?.reopen ?? { count: 0, tickets: [] },
                    close: res?.data?.close ?? { count: 0, tickets: [] },
                })),
                catchError(this.handleError.bind(this))
            );
    }

    createTicket(payload: SupportCreateTicketRequest) {
        return this.http
            .post<{ status: string; message: string; data: { ticket: SupportTicket } }>(this.ticketsUrl, payload)
            .pipe(catchError(this.handleError.bind(this)));
    }

    /**
     * Replies use the create endpoint with `ticketId`; group/priority must not be sent.
     * Replying to a closed ticket reopens it (409 if the ticket was merged).
     */
    replyToTicket(ticketId: number, description: string, attachments: SupportAttachmentInput[] = []) {
        return this.http
            .post<SupportReplyResponse>(this.ticketsUrl, {
                ticketId,
                description,
                ...(attachments.length ? { attachments } : {}),
            })
            .pipe(catchError(this.handleError.bind(this)));
    }

    /**
     * Attachments need the bearer token, so they are fetched as a blob instead of
     * being linked directly. `inline` is used for image previews.
     */
    getAttachment(attachment: SupportArticleAttachment, disposition: 'attachment' | 'inline' = 'attachment'): Observable<Blob> {
        const url = `${environment.baseUrl}${attachment.downloadUrl}`;
        return this.http
            .get(url, {
                responseType: 'blob',
                params: new HttpParams().set('disposition', disposition),
                context: new HttpContext().set(SKIP_LOADER, true),
            })
            .pipe(catchError(this.handleError.bind(this)));
    }

    private handleError(error: HttpErrorResponse) {
        let errorMessage = 'Something went wrong. Please try again later.';

        if (error.status === 413) {
            errorMessage = 'Attachments are too large. Please reduce the file size and try again.';
        } else if (error.status === 409) {
            errorMessage = error.error?.error?.details || error.error?.message
                || 'This ticket was merged and can no longer be replied to.';
        } else if (error.error) {
            if (error.error.error?.details) {
                errorMessage = error.error.error.details;
            } else if (error.error.message) {
                errorMessage = error.error.message;
            }
        }

        return throwError(() => new Error(errorMessage));
    }
}
