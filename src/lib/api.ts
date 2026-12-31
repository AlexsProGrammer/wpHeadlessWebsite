import { normalizeProject, safeImage, type Project, type ProjectImage } from './normalize';

export type { Project, ProjectAcf, ProjectImage } from './normalize';

const TIMEOUT_MS = 15_000;
const RETRIES = 2;
const RETRY_PAUSE_MS = 1000;
const PER_PAGE = 100; // WP REST API maximum

function apiUrl(): string {
  const url = import.meta.env.PUBLIC_WP_API_URL;
  if (!url) {
    throw new Error(
      'PUBLIC_WP_API_URL is not set. Copy .env.example to .env and set it to the WordPress REST API base.'
    );
  }
  return url.replace(/\/+$/, '');
}

/** Fetches and reads a response, with a timeout and retries. The error names the URL. */
async function request<T>(url: string, read: (response: Response) => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    let status: number | undefined;
    try {
      // The signal also covers reading the body.
      const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
      status = response.status;
      if (!response.ok) throw new Error(`HTTP ${status}`);
      return await read(response);
    } catch (error) {
      // A 4xx answer will not change, except for "timeout" and "too many requests".
      const final = status !== undefined && status >= 400 && status < 500 && status !== 408 && status !== 429;
      if (final || attempt >= RETRIES) {
        const reason = error instanceof Error ? error.message : String(error);
        throw new Error(`Request to ${url} failed: ${reason}`, { cause: error });
      }
      await new Promise((resolve) => setTimeout(resolve, RETRY_PAUSE_MS * (attempt + 1)));
    }
  }
}

function fetchJson(url: string): Promise<{ data: any; headers: Headers }> {
  return request(url, async (response) => ({ data: await response.json(), headers: response.headers }));
}

function extractImageFromHtml(html: string): ProjectImage | null {
  const metaPatterns = [
    /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["'][^>]*>/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["'][^>]*>/i,
    /<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["'][^>]*>/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:image["'][^>]*>/i
  ];

  for (const pattern of metaPatterns) {
    const match = html.match(pattern);
    if (match?.[1]) {
      return safeImage(match[1], '');
    }
  }

  const featuredImageMatch = html.match(
    /<img[^>]+src=["']([^"']+)["'][^>]+class=["'][^"']*wp-post-image[^"']*["'][^>]*alt=["']([^"']*)["'][^>]*>/i
  ) ?? html.match(
    /<img[^>]+alt=["']([^"']*)["'][^>]+class=["'][^"']*wp-post-image[^"']*["'][^>]*src=["']([^"']+)["'][^>]*>/i
  ) ?? html.match(
    /<img[^>]+class=["'][^"']*wp-post-image[^"']*["'][^>]+src=["']([^"']+)["'][^>]*>/i
  );

  if (!featuredImageMatch) {
    return null;
  }

  if (featuredImageMatch.length >= 3) {
    const [, first, second] = featuredImageMatch;
    if (first?.startsWith('http')) {
      return safeImage(first, second);
    }

    return safeImage(second, first);
  }

  return safeImage(featuredImageMatch[1], '');
}

async function getProjectPageImage(projectUrl?: string): Promise<ProjectImage | null> {
  if (!projectUrl) return null;

  try {
    return extractImageFromHtml(await request(projectUrl, (response) => response.text()));
  } catch {
    return null;
  }
}

async function fetchProjectPage(page: number): Promise<{ projects: any[]; totalPages: number }> {
  const url = `${apiUrl()}/projects?_embed&per_page=${PER_PAGE}&page=${page}`;
  const { data, headers } = await fetchJson(url);
  if (!Array.isArray(data)) throw new Error(`Request to ${url} failed: the answer is not a list`);
  return { projects: data, totalPages: Number(headers.get('X-WP-TotalPages') || 1) };
}

/** Loads every page of the project list. One failed page fails the whole list. */
async function loadProjects(): Promise<Project[]> {
  const first = await fetchProjectPage(1);
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, first.totalPages - 1) }, (_, i) => fetchProjectPage(i + 2))
  );
  const projects = [first, ...rest].flatMap((page) => page.projects).map(normalizeProject);

  if (projects.length === 0 && !import.meta.env.DEV && process.env.ALLOW_EMPTY_PROJECTS !== '1') {
    throw new Error(
      'WordPress returned 0 projects. Set ALLOW_EMPTY_PROJECTS=1 to publish a site without projects.'
    );
  }
  return projects;
}

let projectList: Promise<Project[]> | undefined;

/** All projects. A build asks WordPress once, the dev server every time so that edits show up. */
export function getAllProjects(): Promise<Project[]> {
  if (import.meta.env.DEV) return loadProjects();
  return (projectList ??= loadProjects());
}

async function getMediaUrl(mediaId?: number): Promise<ProjectImage | null> {
  if (!mediaId) return null;
  try {
    const { data } = await fetchJson(`${apiUrl()}/media/${mediaId}`);
    return safeImage(data.source_url, data.alt_text);
  } catch {
    return null;
  }
}

function getEmbeddedImage(project: Project): ProjectImage | null {
  const media = project._embedded?.['wp:featuredmedia']?.[0];
  return safeImage(media?.source_url, media?.alt_text);
}

async function loadProjectImage(project: Project): Promise<ProjectImage | null> {
  return getEmbeddedImage(project)
    ?? await getMediaUrl(project.featured_media)
    ?? await getProjectPageImage(project.link);
}

const projectImages = new Map<number, Promise<ProjectImage | null>>();

/** The featured image, or the one found on the project's WordPress page. */
export function getProjectImage(project: Project): Promise<ProjectImage | null> {
  if (import.meta.env.DEV) return loadProjectImage(project);
  let image = projectImages.get(project.id);
  if (!image) {
    image = loadProjectImage(project);
    projectImages.set(project.id, image);
  }
  return image;
}
