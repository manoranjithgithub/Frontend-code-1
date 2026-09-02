export type VcsProvider = 'github' | 'gitlab' | 'bitbucket';

export const VCS_PROVIDERS: VcsProvider[] = ['github', 'gitlab', 'bitbucket'];

export const isVcsProvider = (value: unknown): value is VcsProvider =>
  VCS_PROVIDERS.includes(value as VcsProvider);

/**
 * OAuth authorize endpoints per provider.
 * `scope` is sent as a query param when present. Bitbucket derives its scopes
 * from the consumer configuration, so no scope is passed in the authorize URL.
 */
export const VCS_OAUTH_CONFIG: Record<VcsProvider, { authUrl: string; scope: string }> = {
  github: {
    authUrl: 'https://github.com/login/oauth/authorize',
    scope: 'repo,user,email',
  },
  gitlab: {
    authUrl: 'https://gitlab.com/oauth/authorize',
    scope: 'api',
  },
  bitbucket: {
    authUrl: 'https://bitbucket.org/site/oauth2/authorize',
    scope: '',
  },
};

/**
 * Builds the `gitUrl` sent to the backend. The literal `token` placeholder is
 * substituted server-side with the stored OAuth token.
 */
export const buildVcsGitUrl = (
  provider: VcsProvider | string,
  repo: string,
  branch: string
): string => {
  switch (provider) {
    case 'github':
      return `https://token@github.com/${repo}.git -b ${branch}`;
    case 'gitlab':
      return `https://${repo}:token@gitlab.com/${repo}.git -b ${branch}`;
    case 'bitbucket':
      return `https://x-token-auth:token@bitbucket.org/${repo}.git -b ${branch}`;
    default:
      return '';
  }
};
