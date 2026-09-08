export function getDisabledTooltip(
  lastReleaseStatus: string | null | undefined,
  currentStatus: string | null | undefined,
  resourceName: string = ''
): string | null {
  const status = (lastReleaseStatus || currentStatus || '').toLowerCase();
  if (status === 'cancelled' || status === 'failed' || status === 'buildfailed') {
    return 'No successful build found. Please redeploy the application first.';
  }
  if (status === 'deployfailed' || status === 'deploymentfailed') {
    return 'An issue occurred during deployment. We’ll get back to you shortly. Please try redeploying after some time.';
  }
  if (status === 'building') {
    return `${resourceName} cannot be edited while the application is building.`;
  }
  return null;
}
