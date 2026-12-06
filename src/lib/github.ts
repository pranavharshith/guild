import { parseGithubRepo } from './security';

export interface GithubRepoStats {
  fullName: string;
  stars: number;
  forks: number;
  openIssues: number;
  language: string | null;
  updatedAt: string;
  htmlUrl: string;
}

const CACHE_PREFIX = 'guild_gh_repo_v1_';
const CACHE_TTL_MS = 15 * 60 * 1000;

export async function fetchGithubRepoStats(
  githubUrl?: string | null,
  signal?: AbortSignal,
): Promise<GithubRepoStats | null> {
  const parsed = parseGithubRepo(githubUrl);
  if (!parsed) return null;

  const cacheKey = `${CACHE_PREFIX}${parsed.owner}/${parsed.repo}`;
  try {
    const raw = sessionStorage.getItem(cacheKey);
    if (raw) {
      const cached = JSON.parse(raw) as { ts: number; data: GithubRepoStats };
      if (Date.now() - cached.ts < CACHE_TTL_MS) {
        return cached.data;
      }
    }
  } catch {
    // Ignore storage read issues
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort);

  try {
    const res = await fetch(`https://api.github.com/repos/${parsed.owner}/${parsed.repo}`, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      full_name?: string;
      stargazers_count?: number;
      forks_count?: number;
      open_issues_count?: number;
      language?: string | null;
      pushed_at?: string;
      html_url?: string;
    };
    const stats: GithubRepoStats = {
      fullName: json.full_name || `${parsed.owner}/${parsed.repo}`,
      stars: Number(json.stargazers_count ?? 0),
      forks: Number(json.forks_count ?? 0),
      openIssues: Number(json.open_issues_count ?? 0),
      language: json.language ?? null,
      updatedAt: json.pushed_at ? new Date(json.pushed_at).toLocaleDateString() : 'Recent',
      htmlUrl: json.html_url || parsed.htmlUrl,
    };

    try {
      sessionStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), data: stats }));
    } catch {
      // Ignore storage quota issues
    }
    return stats;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', onAbort);
  }
}
