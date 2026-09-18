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
import { SUPPORT_ACCEPT_EXTENSIONS, addSupportFiles, formatFileSize, readSupportAttachments } from '../support-attachments';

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
    readonly acceptExtensions = SUPPORT_ACCEPT_EXTENSIONS;
    readonly formatSize = formatFileSize;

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

    private addFiles(selected: File[]): void {
        const { files, error } = addSupportFiles(this.files, selected);
        this.files = files;
        this.attachmentError = error;
    }

    async submit(): Promise<void> {
        if (this.ticketForm.invalid || this.submitting) {
            this.ticketForm.markAllAsTouched();
            return;
        }

        this.submitting = true;
        let attachments: SupportAttachmentInput[] = [];
        try {
            attachments = await readSupportAttachments(this.files);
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
