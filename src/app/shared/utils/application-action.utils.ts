export type ApplicationAction = 'redeploy' | 'restart';

/** Shared eligibility rules for application actions shown in list and detail views. */
export function isReleaseInProgress(status: unknown): boolean {
  return ['building', 'deploying'].includes(String(status || '').trim().toLowerCase());
}

export function getApplicationActionDisabledReason(
  action: ApplicationAction,
  deployment: any,
  releaseStatus?: unknown
): string | null {
  const sourceType = String(deployment?.sourceCode?.type || '').toLowerCase();
  const applicationStatus = String(deployment?.status || '').toLowerCase();
  const currentReleaseStatus = releaseStatus ?? deployment?.releaseStatus;

  if (isReleaseInProgress(currentReleaseStatus)) {
    return 'Release is already in progress. Please wait.';
  }

  if (action === 'redeploy') {
    if (sourceType === 'file') {
      return 'Redeploy is not available for Compressed file uploads.';
    }
    if (applicationStatus === 'paused') {
      return 'Resume the application to redeploy';
    }
    return null;
  }

  return ['running', 'degraded'].includes(applicationStatus)
    ? null
    : 'Restart is available only when the application is Running or Degraded.';
}

export function canShowRestart(deployment: any, releaseStatus?: unknown): boolean {
  return isReleaseInProgress(releaseStatus ?? deployment?.releaseStatus)
    || ['running', 'degraded'].includes(String(deployment?.status || '').toLowerCase());
}
