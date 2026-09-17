import { Component } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { SHARED_IMPORTS } from '../../../shared/shared-imports';
import {
    SUPPORT_ATTACHMENT_LIMITS,
    SUPPORT_GROUPS,
    SUPPORT_PRIORITIES,
    SupportAttachmentInput,
    SupportGroup,
    SupportPriority,
    SupportService,
} from '../support.service';

@Component({
    selector: 'app-create-ticket',
    standalone: true,
    imports: [SHARED_IMPORTS],
    templateUrl: './create-ticket.component.html',
    styleUrls: ['./create-ticket.component.scss'],
    providers: [SupportService],
})
export class CreateTicketComponent {
    readonly groups = SUPPORT_GROUPS;
    readonly priorities = SUPPORT_PRIORITIES;
    readonly limits = SUPPORT_ATTACHMENT_LIMITS;
    readonly acceptExtensions = SUPPORT_ATTACHMENT_LIMITS.allowedExtensions.map((ext) => `.${ext}`).join(',');

    ticketForm = this.fb.nonNullable.group({
        subject: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(255)]],
        description: ['', [Validators.required, Validators.minLength(1)]],
        group: ['Technical' as SupportGroup, Validators.required],
        priority: ['2 normal' as SupportPriority, Validators.required],
    });

    files: File[] = [];
    attachmentError = '';
    submitting = false;

    constructor(
        private fb: FormBuilder,
        private supportService: SupportService,
        private toastr: ToastrService,
        private router: Router,
    ) { }

    onFilesSelected(event: Event): void {
        const input = event.target as HTMLInputElement;
        const selected = Array.from(input.files || []);
        input.value = '';
        this.addFiles(selected);
    }

    onDrop(event: DragEvent): void {
        event.preventDefault();
        this.addFiles(Array.from(event.dataTransfer?.files || []));
    }

    onDragOver(event: DragEvent): void {
        event.preventDefault();
    }

    removeFile(index: number): void {
        this.files.splice(index, 1);
        this.attachmentError = '';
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

    private addFiles(selected: File[]): void {
        this.attachmentError = '';
        const next = [...this.files];

        for (const file of selected) {
            const ext = file.name.split('.').pop()?.toLowerCase() || '';
            if (!this.limits.allowedExtensions.includes(ext)) {
                this.attachmentError = `"${file.name}" has an unsupported file type.`;
                continue;
            }
            if (file.size > this.limits.maxFileBytes) {
                this.attachmentError = `"${file.name}" exceeds the 10 MB per-file limit.`;
                continue;
            }
            if (next.length >= this.limits.maxFiles) {
                this.attachmentError = `You can attach up to ${this.limits.maxFiles} files.`;
                break;
            }
            const total = next.reduce((sum, f) => sum + f.size, 0) + file.size;
            if (total > this.limits.maxTotalBytes) {
                this.attachmentError = 'Total attachment size cannot exceed 20 MB.';
                continue;
            }
            next.push(file);
        }

        this.files = next;
    }

    private readAsBase64(file: File): Promise<SupportAttachmentInput> {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
                const result = String(reader.result || '');
                resolve({
                    filename: file.name,
                    mimeType: file.type || undefined,
                    data: result.substring(result.indexOf(',') + 1),
                });
            };
            reader.onerror = () => reject(reader.error);
            reader.readAsDataURL(file);
        });
    }

    async submit(): Promise<void> {
        if (this.ticketForm.invalid || this.submitting) {
            this.ticketForm.markAllAsTouched();
            return;
        }

        this.submitting = true;
        let attachments: SupportAttachmentInput[] = [];
        try {
            attachments = await Promise.all(this.files.map((file) => this.readAsBase64(file)));
        } catch {
            this.submitting = false;
            this.toastr.error('Unable to read the attached files.');
            return;
        }

        const { subject, description, group, priority } = this.ticketForm.getRawValue();
        this.supportService.createTicket({
            subject: subject.trim(),
            description: description.trim(),
            group,
            priority,
            ...(attachments.length ? { attachments } : {}),
        }).subscribe({
            next: (res) => {
                this.submitting = false;
                const number = res?.data?.ticket?.number;
                this.toastr.success(number ? `Ticket #${number} created successfully.` : 'Ticket created successfully.');
                this.router.navigate(['/support/tickets'], {
                    queryParams: res?.data?.ticket?.id ? { ticket: res.data.ticket.id } : undefined,
                });
            },
            error: (err: Error) => {
                this.submitting = false;
                this.toastr.error(err?.message || 'Ticket creation failed.');
            },
        });
    }

    cancel(): void {
        this.router.navigate(['/support/tickets']);
    }
}
