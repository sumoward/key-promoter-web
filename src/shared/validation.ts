import type { ShortcutRule, SiteConfig } from "./types.js";

export type ValidationResult =
  | { ok: true; sites: SiteConfig[] }
  | { ok: false; errors: string[] };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function validateRule(raw: unknown, siteIdx: number, ruleIdx: number, errors: string[]): ShortcutRule | null {
  const prefix = `Site #${siteIdx + 1}, rule #${ruleIdx + 1}`;
  if (!isRecord(raw)) {
    errors.push(`${prefix}: must be an object.`);
    return null;
  }

  if (!isNonEmptyString(raw.id)) {
    errors.push(`${prefix}: "id" must be a non-empty string.`);
  }
  if (!isNonEmptyString(raw.label)) {
    errors.push(`${prefix}: "label" must be a non-empty string.`);
  }

  if (!Array.isArray(raw.keys) || raw.keys.length === 0 || !raw.keys.every(isNonEmptyString)) {
    errors.push(`${prefix}: "keys" must be a non-empty array of strings (e.g. ["Mod+K"]).`);
  }

  if (
    !Array.isArray(raw.selectors) ||
    raw.selectors.length === 0 ||
    !raw.selectors.every(isNonEmptyString)
  ) {
    errors.push(`${prefix}: "selectors" must be a non-empty array of CSS selector strings.`);
  }

  if (raw.textMatch !== undefined && !isNonEmptyString(raw.textMatch)) {
    errors.push(`${prefix}: "textMatch" must be a non-empty string when provided.`);
  }

  if (raw.urlPattern !== undefined) {
    if (!isNonEmptyString(raw.urlPattern)) {
      errors.push(`${prefix}: "urlPattern" must be a non-empty regex string when provided.`);
    } else {
      try {
        new RegExp(raw.urlPattern);
      } catch {
        errors.push(`${prefix}: "urlPattern" is not a valid regular expression.`);
      }
    }
  }

  if (errors.length > 0) return null;

  const rule: ShortcutRule = {
    id: (raw.id as string).trim(),
    label: (raw.label as string).trim(),
    keys: (raw.keys as string[]).map((k) => k.trim()),
    selectors: (raw.selectors as string[]).map((s) => s.trim())
  };
  if (isNonEmptyString(raw.textMatch)) {
    rule.textMatch = raw.textMatch.trim();
  }
  if (isNonEmptyString(raw.urlPattern)) {
    rule.urlPattern = raw.urlPattern.trim();
  }
  return rule;
}

export function validateCustomSitesJson(rawJson: string): ValidationResult {
  const trimmed = rawJson.trim();
  if (!trimmed) {
    return { ok: true, sites: [] };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Invalid JSON";
    return { ok: false, errors: [`JSON parse error: ${msg}`] };
  }

  if (!Array.isArray(parsed)) {
    return { ok: false, errors: ["Root value must be a JSON array of site configurations."] };
  }

  const errors: string[] = [];
  const sites: SiteConfig[] = [];
  const seenSiteIds = new Set<string>();
  const seenRuleIds = new Set<string>();

  parsed.forEach((rawSite, siteIdx) => {
    const prefix = `Site #${siteIdx + 1}`;
    if (!isRecord(rawSite)) {
      errors.push(`${prefix}: must be an object.`);
      return;
    }

    const siteErrorsStart = errors.length;
    if (!isNonEmptyString(rawSite.id)) {
      errors.push(`${prefix}: "id" must be a non-empty string.`);
    } else if (seenSiteIds.has(rawSite.id.trim())) {
      errors.push(`${prefix}: duplicate site id "${rawSite.id.trim()}".`);
    } else {
      seenSiteIds.add(rawSite.id.trim());
    }

    if (!isNonEmptyString(rawSite.name)) {
      errors.push(`${prefix}: "name" must be a non-empty string.`);
    }

    if (
      !Array.isArray(rawSite.hosts) ||
      rawSite.hosts.length === 0 ||
      !rawSite.hosts.every(isNonEmptyString)
    ) {
      errors.push(`${prefix}: "hosts" must be a non-empty array of hostnames (e.g. ["app.slack.com"]).`);
    }

    if (!Array.isArray(rawSite.rules) || rawSite.rules.length === 0) {
      errors.push(`${prefix}: "rules" must be a non-empty array.`);
    }

    const validatedRules: ShortcutRule[] = [];
    if (Array.isArray(rawSite.rules)) {
      rawSite.rules.forEach((rawRule, ruleIdx) => {
        const ruleErrors: string[] = [];
        const rule = validateRule(rawRule, siteIdx, ruleIdx, ruleErrors);
        if (ruleErrors.length > 0) {
          errors.push(...ruleErrors);
        } else if (rule) {
          if (seenRuleIds.has(rule.id)) {
            errors.push(`${prefix}, rule #${ruleIdx + 1}: duplicate rule id "${rule.id}".`);
          } else {
            seenRuleIds.add(rule.id);
            validatedRules.push(rule);
          }
        }
      });
    }

    if (errors.length === siteErrorsStart) {
      sites.push({
        id: (rawSite.id as string).trim(),
        name: (rawSite.name as string).trim(),
        hosts: (rawSite.hosts as string[]).map((h) => h.trim().toLowerCase()),
        builtIn: false,
        rules: validatedRules
      });
    }
  });

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return { ok: true, sites };
}

export const SAMPLE_CUSTOM_SITES_JSON = JSON.stringify(
  [
    {
      id: "slack",
      name: "Slack",
      hosts: ["app.slack.com"],
      rules: [
        {
          id: "slack:quick-switcher",
          label: "Quick switcher",
          keys: ["Mod+K"],
          selectors: ['button[data-qa="top_nav_search"]', 'button[aria-label*="Search" i]']
        },
        {
          id: "slack:new-message",
          label: "New message",
          keys: ["Mod+N"],
          selectors: ['button[data-qa="start_new_message"]', 'button[aria-label="New message"]']
        }
      ]
    }
  ],
  null,
  2
);
