import { describe, expect, it } from "vitest";
import { BUILT_IN_SITES } from "../src/shared/builtInRules.js";
import {
  findMatchingRule,
  findMatchingSite,
  hostMatches,
  isEditableTarget,
  matchesChord,
  ShortcutSequenceMatcher
} from "../src/shared/matcher.js";
import type { SiteConfig } from "../src/shared/types.js";

describe("host and site matching", () => {
  it("matches exact and wildcard hosts", () => {
    expect(hostMatches("mail.google.com", "mail.google.com")).toBe(true);
    expect(hostMatches("MAIL.GOOGLE.COM", "mail.google.com")).toBe(true);
    expect(hostMatches("www.notion.so", "*.notion.so")).toBe(true);
    expect(hostMatches("notion.so", "*.notion.so")).toBe(true);
    expect(hostMatches("evilnotion.so", "*.notion.so")).toBe(false);
  });

  it("respects siteEnabled flags", () => {
    const enabled = { gmail: true, github: false };
    expect(findMatchingSite("mail.google.com", BUILT_IN_SITES, enabled)?.id).toBe("gmail");
    expect(findMatchingSite("github.com", BUILT_IN_SITES, enabled)).toBeNull();
  });
});

describe("DOM selector and rule matching", () => {
  it("matches nested child clicks inside Gmail Compose button", () => {
    document.body.innerHTML = `
      <div role="button" gh="cm">
        <span class="label">Compose</span>
      </div>
    `;
    const gmail = BUILT_IN_SITES.find((s) => s.id === "gmail")!;
    const span = document.querySelector("span.label")!;
    const match = findMatchingRule(span, gmail);
    expect(match?.rule.id).toBe("gmail:compose");
  });

  it("distinguishes Reply vs Reply all via textMatch regex", () => {
    document.body.innerHTML = `
      <span role="link" id="reply-all">Reply all</span>
      <span role="link" id="reply">Reply</span>
    `;
    const gmail = BUILT_IN_SITES.find((s) => s.id === "gmail")!;
    expect(findMatchingRule(document.getElementById("reply-all"), gmail)?.rule.id).toBe(
      "gmail:reply-all"
    );
    expect(findMatchingRule(document.getElementById("reply"), gmail)?.rule.id).toBe(
      "gmail:reply"
    );
  });

  it("enforces urlPattern on GitHub New Issue rule", () => {
    document.body.innerHTML = `<a href="/org/repo/issues/new" id="new-issue">New issue</a>`;
    const github = BUILT_IN_SITES.find((s) => s.id === "github")!;
    const link = document.getElementById("new-issue")!;

    expect(findMatchingRule(link, github, "/org/repo/issues")?.rule.id).toBe(
      "github:new-issue"
    );
    expect(findMatchingRule(link, github, "/org/repo/pulls")).toBeNull();
  });

  it("matches Linear and Notion controls", () => {
    document.body.innerHTML = `
      <button aria-label="New issue" id="lin-new">New issue</button>
      <div class="notion-sidebar-container">
        <div role="button" id="not-search">Search</div>
      </div>
    `;
    const linear = BUILT_IN_SITES.find((s) => s.id === "linear")!;
    const notion = BUILT_IN_SITES.find((s) => s.id === "notion")!;

    expect(findMatchingRule(document.getElementById("lin-new"), linear)?.rule.id).toBe(
      "linear:new-issue"
    );
    expect(findMatchingRule(document.getElementById("not-search"), notion)?.rule.id).toBe(
      "notion:quick-find"
    );
  });

  it("gracefully ignores invalid custom CSS selectors", () => {
    document.body.innerHTML = `<button id="ok">Save</button>`;
    const customSite: SiteConfig = {
      id: "custom",
      name: "Custom",
      hosts: ["example.com"],
      rules: [
        {
          id: "custom:save",
          label: "Save",
          keys: ["Mod+S"],
          selectors: ["button[[[invalid", "#ok"]
        }
      ]
    };
    const match = findMatchingRule(document.getElementById("ok"), customSite);
    expect(match?.rule.id).toBe("custom:save");
  });

  it("detects editable targets", () => {
    document.body.innerHTML = `
      <input id="inp" type="text" />
      <div contenteditable="true"><span id="ce-child">hi</span></div>
      <button id="btn">Click</button>
    `;
    expect(isEditableTarget(document.getElementById("inp"))).toBe(true);
    expect(isEditableTarget(document.getElementById("ce-child"))).toBe(true);
    expect(isEditableTarget(document.getElementById("btn"))).toBe(false);
  });
});

describe("keyboard shortcut matching", () => {
  it("matches OS-aware chords", () => {
    const macCmdK = { key: "k", metaKey: true, ctrlKey: false, altKey: false, shiftKey: false };
    const winCtrlK = { key: "k", metaKey: false, ctrlKey: true, altKey: false, shiftKey: false };

    expect(matchesChord(macCmdK, "Mod+K", "mac")).toBe(true);
    expect(matchesChord(macCmdK, "Mod+K", "win")).toBe(false);
    expect(matchesChord(winCtrlK, "Mod+K", "win")).toBe(true);
    expect(matchesChord(winCtrlK, "Mod+K", "mac")).toBe(false);
  });

  it("matches 2-key sequences within timeout window", () => {
    const github = BUILT_IN_SITES.find((s) => s.id === "github")!;
    const tracker = new ShortcutSequenceMatcher(800);

    const gKey = { key: "g", metaKey: false, ctrlKey: false, altKey: false, shiftKey: false };
    const iKey = { key: "i", metaKey: false, ctrlKey: false, altKey: false, shiftKey: false };

    expect(tracker.match(gKey, github.rules, "mac", 1000)).toBeNull();
    expect(tracker.match(iKey, github.rules, "mac", 1400)?.id).toBe("github:go-issues");

    // Expired sequence window should not match
    expect(tracker.match(gKey, github.rules, "mac", 2000)).toBeNull();
    expect(tracker.match(iKey, github.rules, "mac", 3500)).toBeNull();
  });
});
