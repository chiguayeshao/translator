/**
 * Per-site DOM tweaks. v1 ships empty — add rules here or in a future Pro package.
 */
export interface SiteAdapter {
  /** Hostname match, e.g. "twitter.com" */
  host: string;
  /** Optional CSS selector narrowing main content */
  contentSelector?: string;
  /** Skip translation inside these selectors */
  excludeSelectors?: string[];
}

const adapters: SiteAdapter[] = [];

export function getAdapterForHost(hostname: string): SiteAdapter | undefined {
  return adapters.find(
    (a) => hostname === a.host || hostname.endsWith(`.${a.host}`),
  );
}

export function registerAdapter(adapter: SiteAdapter): void {
  adapters.push(adapter);
}
