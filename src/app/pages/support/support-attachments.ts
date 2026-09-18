import { SUPPORT_ATTACHMENT_LIMITS, SupportAttachmentInput } from './support.service';

export const SUPPORT_ACCEPT_EXTENSIONS = SUPPORT_ATTACHMENT_LIMITS.allowedExtensions.map((ext) => `.${ext}`).join(',');

/**
 * Adds files to the current selection, enforcing the API limits
 * (type, 10 MB per file, 5 files, 20 MB total). Rejected files are skipped
 * and the last reason is returned as `error`.
 */
export function addSupportFiles(current: File[], selected: File[]): { files: File[]; error: string } {
    const limits = SUPPORT_ATTACHMENT_LIMITS;
    const files = [...current];
    let error = '';

    for (const file of selected) {
        const ext = file.name.split('.').pop()?.toLowerCase() || '';
        if (!limits.allowedExtensions.includes(ext)) {
            error = `"${file.name}" has an unsupported file type.`;
            continue;
        }
        if (file.size > limits.maxFileBytes) {
            error = `"${file.name}" exceeds the 10 MB per-file limit.`;
            continue;
        }
        if (files.length >= limits.maxFiles) {
            error = `You can attach up to ${limits.maxFiles} files.`;
            break;
        }
        const total = files.reduce((sum, f) => sum + f.size, 0) + file.size;
        if (total > limits.maxTotalBytes) {
            error = 'Total attachment size cannot exceed 20 MB.';
            continue;
        }
        files.push(file);
    }

    return { files, error };
}

/** Reads files as base64 (without the data: URL prefix), as the API expects. */
export function readSupportAttachments(files: File[]): Promise<SupportAttachmentInput[]> {
    return Promise.all(files.map((file) => new Promise<SupportAttachmentInput>((resolve, reject) => {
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
    })));
}

export function formatFileSize(bytes: number): string {
    if (bytes < 1024) {
        return `${bytes} B`;
    }
    if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
