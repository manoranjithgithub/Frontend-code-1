import { Component, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { SHARED_IMPORTS } from '../../../shared/shared-imports';
import { CronjobsService } from '../cronjobs.service';
import { SharedService } from '../../../shared/services/shared.service';
import { DeploymentsService } from '../../deployments/deployment.service';
import { VALIDATION_REGEX } from '../../../core/constants/validation-regex.constant';
import { VcsProvider, buildVcsGitUrl, isVcsProvider } from '../../../core/constants/vcs.constant';
import { ModalComponent } from '../../../shared/components/model/model.component';
import { ModalConfig } from '../../../shared/components/model/modal.config';
import { catchError, concatMap, of, tap } from 'rxjs';
import { EnvironmentVariablesComponent } from '../../deployments/environment-variables/environment-variables.component';
import { DeploymentSecretsComponent } from '../../deployments/deployment-secrets/deployment-secrets.component';

@Component({
    selector: 'app-create-cronjob',
    standalone: true,
    imports: [SHARED_IMPORTS, ModalComponent, EnvironmentVariablesComponent, DeploymentSecretsComponent],
    templateUrl: './create-cronjob.component.html',
    styleUrls: ['./create-cronjob.component.scss'],
    providers: [CronjobsService, DeploymentsService]
})
export class CreateCronjobComponent implements OnInit {
    submitting = false;
    resources: any[] = [];
    selectedResource: any;
    sourceOptions = [
        { logo: 'assets/images/logos/github.png', name: 'Deploy from GitHub repo', value: 'github' },
        { logo: 'assets/images/logos/gitlab.png', name: 'Deploy from GitLab repo', value: 'gitlab' },
        { logo: 'assets/images/logos/bitbucket.svg', name: 'Deploy from Bitbucket repo', value: 'bitbucket' },
        { logo: 'assets/images/logos/zip.png', name: 'Deploy zip/tar', value: 'zip' },
    ];
    reposList: any[] = [];
    branches: string[] = [];
    currentProjectId = '';
    selectedArchive: File | null = null;
    archiveUploadError = '';
    private archiveS3Key = '';
    environmentData: { data: Record<string, string> } = { data: {} };
    secretData: { data: Array<{ EnvVariable: string; Value: string }> } = { data: [] };
    selectedConfigFile: File | null = null;
    configFileError = '';
    @ViewChild('archiveUploadModal') archiveUploadModal?: ModalComponent;
    archiveUploadConfig: ModalConfig = {
        modalTitle: 'Upload CronJob Archive',
        width: '500px',
        hideDismissButton: () => true,
        hideCloseButton: () => false,
    };
    steps = ['General', 'Environment variable', 'Secrets', 'Config as file'];
    currentStep = 0;

    cronjobForm = this.fb.group({
        name: ['', [Validators.required, Validators.maxLength(40), Validators.pattern(VALIDATION_REGEX.APP_NAME)]],
        schedule: ['*/15 * * * *', [Validators.required]],
        sourceType: ['', [Validators.required]],
        selectedRepo: [null as string | number | null],
        branchName: [null as string | null],
        folderPath: ['', [Validators.maxLength(100)]],
        dockerFileName: ['', [Validators.maxLength(40)]],
        instanceType: [null, [Validators.required]],
        configName: [''],
        configPath: ['', [Validators.maxLength(120)]],
        configData: [''],
    });
    archiveUploadForm = this.fb.group({
        archiveFile: ['', [Validators.required]],
    });

    constructor(
        private fb: FormBuilder,
        private cronjobsService: CronjobsService,
        private deploymentsService: DeploymentsService,
        private sharedService: SharedService,
        private toastr: ToastrService,
        private router: Router,
    ) { }

    ngOnInit(): void {
        this.currentProjectId = this.getStoredValue('project')?.id || '';
        this.deploymentsService.getInstanceTypes().subscribe({
            next: (res: any) => {
                const items = Array.isArray(res?.data) ? res.data.slice() : [];
                items.sort((a: any, b: any) => {
                    const pa = parseFloat(String(a.price || a.instanceHourRate || '').replace(/[^0-9.]/g, '')) || 0;
                    const pb = parseFloat(String(b.price || b.instanceHourRate || '').replace(/[^0-9.]/g, '')) || 0;
                    return pa - pb;
                });
                this.resources = items;
                const defaultResource = this.resources.find((r) => r.instanceType === 'femto.m') || this.resources[0];
                if (defaultResource) {
                    this.cronjobForm.get('instanceType')?.setValue(defaultResource);
                    this.selectedResource = defaultResource;
                }
            }
        });

        this.cronjobForm.get('instanceType')?.valueChanges.subscribe((value) => {
            this.selectedResource = value;
        });

        this.cronjobForm.get('selectedRepo')?.valueChanges.subscribe((repositoryId) => {
            if (repositoryId) {
                this.loadBranches(repositoryId);
            }
        });
    }

    goToStep(index: number): void {
        if (index < 0 || index > this.currentStep) return;
        this.currentStep = index;
    }

    nextStep(): void {
        if (!this.validateCurrentStep()) return;
        if (this.currentStep < this.steps.length - 1) {
            this.currentStep += 1;
        }
    }

    prevStep(): void {
        if (this.currentStep > 0) {
            this.currentStep -= 1;
        }
    }

    isLastStep(): boolean {
        return this.currentStep === this.steps.length - 1;
    }

    get isVcsSourceSelected(): boolean {
        return isVcsProvider(this.cronjobForm.get('sourceType')?.value);
    }

    onSourceTypeChange(): void {
        const sourceType = this.cronjobForm.get('sourceType')?.value;
        this.reposList = [];
        this.branches = [];
        this.cronjobForm.patchValue({ selectedRepo: null, branchName: null }, { emitEvent: false });

        if (isVcsProvider(sourceType)) {
            this.loadRepositories(sourceType);
        } else if (sourceType === 'zip') {
            this.openArchiveUploadModal();
        }
    }

    openArchiveUploadModal(): void {
        this.archiveUploadError = '';
        this.archiveUploadModal?.open();
    }

    onArchiveUploadModalClosed(): void {
        if (!this.selectedArchive) {
            this.archiveUploadError = 'Please select a zip or tar archive.';
        }
    }

    onArchiveFileSelected(event: Event): void {
        const input = event.target as HTMLInputElement;
        const file = input.files?.[0] || null;
        this.selectedArchive = null;
        this.archiveS3Key = '';
        this.archiveUploadError = '';

        if (!file) {
            this.archiveUploadForm.get('archiveFile')?.reset();
            return;
        }

        const extension = file.name.split('.').pop()?.toLowerCase();
        if (!['zip', 'tar'].includes(extension || '')) {
            this.archiveUploadError = 'Only .zip and .tar files are supported.';
        } else if (file.size === 0) {
            this.archiveUploadError = 'The selected archive is empty.';
        } else if (file.size > 500_000_000) {
            this.archiveUploadError = 'Archive size cannot exceed 500 MB.';
        } else {
            this.selectedArchive = file;
        }

        this.archiveUploadForm.get('archiveFile')?.setValue(this.selectedArchive?.name || '');
        this.archiveUploadForm.get('archiveFile')?.updateValueAndValidity();
    }

    confirmArchiveUpload(): void {
        if (this.archiveUploadForm.invalid || !this.selectedArchive) return;
        this.archiveUploadError = '';
        this.archiveUploadModal?.dismiss();
    }

    onEnvironmentDetails(data: { data?: Record<string, string> }): void {
        this.environmentData = { data: data?.data || {} };
    }

    onSecretDetails(data: { data?: Array<{ EnvVariable: string; Value: string }> }): void {
        this.secretData = { data: data?.data || [] };
    }

    onConfigFileSelected(event: Event): void {
        const file = (event.target as HTMLInputElement).files?.[0] || null;
        this.selectedConfigFile = null;
        this.configFileError = '';

        if (!file) return;
        const extension = file.name.split('.').pop()?.toLowerCase();
        if (!['json', 'yml', 'yaml'].includes(extension || '')) {
            this.configFileError = 'Only .json, .yml, and .yaml files are supported.';
            return;
        }
        if (file.size > 1_000_000) {
            this.configFileError = 'Config file size cannot exceed 1 MB.';
            return;
        }

        const reader = new FileReader();
        reader.onload = () => {
            this.selectedConfigFile = file;
            this.cronjobForm.patchValue({
                configName: file.name.replace(/\.[^/.]+$/, ''),
                configData: String(reader.result || ''),
            });
        };
        reader.readAsText(file);
    }

    clearConfigFile(): void {
        this.selectedConfigFile = null;
        this.configFileError = '';
        this.cronjobForm.patchValue({ configName: '', configData: '' });
    }

    submitFromStepper(): void {
        if (!this.validateCurrentStep()) return;
        this.submit();
    }

    private validateCurrentStep(): boolean {
        const sourceType = this.cronjobForm.get('sourceType')?.value;
        const stepControlGroups = [
            [
                'name',
                'schedule',
                'sourceType',
                'selectedRepo',
                'branchName',
                'instanceType',
                'folderPath',
                'dockerFileName',
            ],
            [],
            [],
            ['configPath'],
        ];

        const controlsToValidate = stepControlGroups[this.currentStep] || [];
        controlsToValidate.forEach((key) => this.cronjobForm.get(key)?.markAsTouched());

        if (this.currentStep === 0) {
            if (isVcsProvider(sourceType)) {
                this.cronjobForm.get('selectedRepo')?.setValidators([Validators.required]);
                this.cronjobForm.get('branchName')?.setValidators([Validators.required]);
            } else if (sourceType === 'zip') {
                this.cronjobForm.get('selectedRepo')?.clearValidators();
                this.cronjobForm.get('branchName')?.clearValidators();
            } else {
                this.cronjobForm.get('selectedRepo')?.clearValidators();
                this.cronjobForm.get('branchName')?.clearValidators();
            }
            this.cronjobForm.get('selectedRepo')?.updateValueAndValidity({ emitEvent: false });
            this.cronjobForm.get('branchName')?.updateValueAndValidity({ emitEvent: false });
        }

        return controlsToValidate.every((key) => this.cronjobForm.get(key)?.valid !== false)
            && (sourceType !== 'zip' || !!this.selectedArchive);
    }

    submit(): void {
        if (this.submitting) return;

        if (this.cronjobForm.invalid) {
            this.cronjobForm.markAllAsTouched();
            return;
        }

        const project = this.getStoredValue('project');
        const environment = this.getStoredValue('environment');

        if (!project?.id || !environment?.id) {
            this.toastr.error('Please select a project and environment before creating a cronjob.');
            return;
        }

        const payload = this.buildPayload(project.id, environment.id);
        if (!payload) return;

        this.submitting = true;
        this.sharedService.show();

        const createCronjob = () => this.cronjobsService.createCronjob(payload).subscribe({
            next: (res: any) => {
                if (String(res?.status || '').toLowerCase() === 'success' || res?.data) {
                    this.toastr.success('Cronjob created successfully.');
                    this.router.navigate(['/cronjobs']);
                    return;
                }
                this.toastr.error(res?.message || 'Cronjob creation failed.');
            },
            error: (error: Error) => {
                this.toastr.error(error?.message || 'Cronjob creation failed.');
            },
            complete: () => {
                this.submitting = false;
                this.sharedService.hide();
            }
        });

        if (this.cronjobForm.get('sourceType')?.value !== 'zip') {
            createCronjob();
            return;
        }

        this.uploadArchiveToS3(payload, createCronjob);
    }

    cancel(): void {
        this.router.navigate(['/cronjobs']);
    }

    private buildPayload(projectId: string, environmentId: string): any | null {
        const value = this.cronjobForm.value;

        const sourceType = value.sourceType;
        const selectedInstanceType: any = value.instanceType as any;
        if (!sourceType) {
            this.toastr.error('Please select a deployment type.');
            return null;
        }
        if (isVcsProvider(sourceType) && (!value.selectedRepo || !value.branchName)) {
            this.toastr.error('Please select a repository and branch.');
            return null;
        }

        if (sourceType === 'zip' && !this.selectedArchive) {
            this.toastr.error('Please select a zip or tar archive.');
            return null;
        }

        const payload = {
            name: value.name?.trim(),
            schedule: value.schedule?.trim(),
            projectId,
            environmentId,
            sourceCode: {
                type: sourceType === 'zip' ? 'file' : 'git',
                gitUrl: sourceType === 'zip'
                    ? undefined
                    : this.buildGitUrl(sourceType as VcsProvider, value.selectedRepo!, value.branchName!),
                s3FileKey: sourceType === 'zip' ? this.archiveS3Key || undefined : undefined,
                folderPath: value.folderPath?.trim() || undefined,
                dockerFileName: value.dockerFileName?.trim() || undefined,
            },
            application: {
                replicas: '1',
                instanceType: selectedInstanceType?.instanceType || selectedInstanceType
            },
            config: {
                name: value.configName?.trim()||null,
                path: value.configPath?.trim()||null,
                data: value.configData?.trim()||null,
            },
            secret: this.toKeyValueMap(this.secretData.data),
            environment: this.environmentData.data,
        };

        // return this.pruneEmpty(payload);
        return payload;
    }

    private uploadArchiveToS3(payload: any, createCronjob: () => void): void {
        const archive = this.selectedArchive;
        const extension = archive?.name.split('.').pop()?.toLowerCase();
        if (!archive || !extension) {
            this.toastr.error('Please select a zip or tar archive.');
            this.submitting = false;
            this.sharedService.hide();
            return;
        }

        this.deploymentsService.getS3Details(extension).pipe(
            concatMap((response: any) => {
                const s3Data = response?.data;
                if (!s3Data?.uploadUrl || !s3Data?.s3Key) {
                    throw new Error('Unable to prepare archive upload.');
                }
                return this.deploymentsService.uploadFileToS3(s3Data.uploadUrl, archive, s3Data.contentType).pipe(
                    tap(() => {
                        this.archiveS3Key = s3Data.s3Key;
                        payload.sourceCode.s3FileKey = s3Data.s3Key;
                    })
                );
            }),
            catchError((error) => {
                this.toastr.error(error?.message || 'Archive upload failed. Please try again.');
                this.submitting = false;
                this.sharedService.hide();
                return of(false);
            })
        ).subscribe((uploaded) => {
            if (uploaded) {
                createCronjob();
                return;
            }
            this.toastr.error('Archive upload failed. Please try again.');
            this.submitting = false;
            this.sharedService.hide();
        });
    }

    private loadRepositories(provider: VcsProvider): void {
        if (!this.currentProjectId) {
            this.toastr.error('Please select a project before choosing a repository.');
            return;
        }

        this.deploymentsService.getAvailableRepos(provider, this.currentProjectId).subscribe({
            next: (response: any) => {
                const repositories = Array.isArray(response?.data) ? response.data : [];
                this.reposList = (provider === 'gitlab'
                    ? repositories.filter((repository: any) => repository.permission === true)
                    : repositories
                ).map((repository: any) => ({
                    ...repository,
                    id: repository.id ?? repository.uuid ?? repository.full_name,
                }));
                if (!this.reposList.length) {
                    this.toastr.error('No repositories are available for the selected account.');
                    return;
                }
                this.cronjobForm.get('selectedRepo')?.setValue(this.reposList[0].id);
            },
            error: () => this.toastr.error('Unable to fetch repositories. Connect the selected provider in project settings and try again.')
        });
    }

    private loadBranches(repositoryId: string | number): void {
        const provider = this.cronjobForm.get('sourceType')?.value;
        if (!isVcsProvider(provider) || !this.currentProjectId) return;

        const repository = this.reposList.find((item: any) => String(item.id) === String(repositoryId));
        const repoIdOrName = provider === 'gitlab' ? repository?.id : repository?.full_name;
        if (!repoIdOrName) return;

        this.deploymentsService.getAvailableBranches(this.currentProjectId, provider, repoIdOrName).subscribe({
            next: (response: any) => {
                this.branches = Array.isArray(response?.data) ? response.data : [];
                this.cronjobForm.get('branchName')?.setValue(this.branches[0] || null);
                if (!this.branches.length) {
                    this.toastr.error('No branches are available for the selected repository.');
                }
            },
            error: () => this.toastr.error('Unable to fetch branches for the selected repository.')
        });
    }

    private buildGitUrl(provider: VcsProvider, repositoryId: string | number, branchName: string): string {
        const repository = this.reposList.find((item: any) => String(item.id) === String(repositoryId));
        const repositoryPath = provider === 'gitlab' ? repository?.path_with_namespace : repository?.full_name;
        if (!repositoryPath || !branchName) return '';

        return buildVcsGitUrl(provider, repositoryPath, branchName);
    }

    private toKeyValueMap(items: Array<{ EnvVariable: string; Value: string }>): Record<string, string> {
        return items.reduce((result, item) => {
            result[item.EnvVariable] = item.Value;
            return result;
        }, {} as Record<string, string>);
    }

    private pruneEmpty(obj: any): any {
        if (Array.isArray(obj)) {
            return obj.map((v) => this.pruneEmpty(v)).filter((v) => v !== undefined && v !== null && v !== '');
        }

        if (obj && typeof obj === 'object') {
            const result: any = {};
            Object.keys(obj).forEach((key) => {
                const value = this.pruneEmpty(obj[key]);
                if (value !== undefined && value !== null && value !== '') {
                    if (typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length === 0) {
                        return;
                    }
                    result[key] = value;
                }
            });
            return result;
        }

        return obj;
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
