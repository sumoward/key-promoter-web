import type { SiteConfig } from "./types.js";

export const BUILT_IN_SITES: SiteConfig[] = [
  {
    id: "gmail",
    name: "Gmail",
    hosts: ["mail.google.com"],
    builtIn: true,
    rules: [
      {
        id: "gmail:compose",
        label: "Compose",
        keys: ["C"],
        selectors: [
          'div[role="button"][gh="cm"]',
          '.T-I.T-I-KE[role="button"]',
          '[role="button"][aria-label="Compose"]'
        ]
      },
      {
        id: "gmail:search",
        label: "Search mail",
        keys: ["/"],
        selectors: [
          'input[aria-label*="Search mail" i]',
          'input[name="q"][aria-label*="Search" i]',
          'form[role="search"] input'
        ]
      },
      {
        id: "gmail:archive",
        label: "Archive",
        keys: ["E"],
        selectors: [
          '[role="button"][aria-label="Archive"]',
          '[role="button"][data-tooltip="Archive"]',
          'div[act="7"]'
        ]
      },
      {
        id: "gmail:delete",
        label: "Delete",
        keys: ["#"],
        selectors: [
          '[role="button"][aria-label="Delete"]',
          '[role="button"][data-tooltip="Delete"]',
          'div[act="10"]'
        ]
      },
      {
        id: "gmail:mark-unread",
        label: "Mark as unread",
        keys: ["Shift+U"],
        selectors: [
          '[role="button"][aria-label="Mark as unread"]',
          '[role="button"][data-tooltip="Mark as unread"]'
        ]
      },
      {
        id: "gmail:reply-all",
        label: "Reply all",
        keys: ["A"],
        selectors: [
          '[role="button"][aria-label="Reply all"]',
          '[role="button"][data-tooltip="Reply all"]',
          'span[role="link"]'
        ],
        textMatch: "/^reply all$/i"
      },
      {
        id: "gmail:reply",
        label: "Reply",
        keys: ["R"],
        selectors: [
          '[role="button"][aria-label="Reply"]',
          '[role="button"][data-tooltip="Reply"]',
          'span[role="link"]'
        ],
        textMatch: "/^reply$/i"
      },
      {
        id: "gmail:forward",
        label: "Forward",
        keys: ["F"],
        selectors: [
          '[role="button"][aria-label="Forward"]',
          '[role="button"][data-tooltip="Forward"]',
          'span[role="link"]'
        ],
        textMatch: "/^forward$/i"
      },
      {
        id: "gmail:send",
        label: "Send message",
        keys: ["Mod+Enter"],
        selectors: [
          'div[role="button"][data-tooltip*="Send" i]',
          'div[role="button"][aria-label*="Send" i]'
        ]
      },
      {
        id: "gmail:go-inbox",
        label: "Go to Inbox",
        keys: ["G", "I"],
        selectors: ['a[href*="#inbox"]', '[role="link"][aria-label^="Inbox"]']
      },
      {
        id: "gmail:go-starred",
        label: "Go to Starred",
        keys: ["G", "S"],
        selectors: ['a[href*="#starred"]', '[role="link"][aria-label^="Starred"]']
      },
      {
        id: "gmail:go-sent",
        label: "Go to Sent",
        keys: ["G", "T"],
        selectors: ['a[href*="#sent"]', '[role="link"][aria-label^="Sent"]']
      },
      {
        id: "gmail:go-drafts",
        label: "Go to Drafts",
        keys: ["G", "D"],
        selectors: ['a[href*="#drafts"]', '[role="link"][aria-label^="Drafts"]']
      }
    ]
  },
  {
    id: "github",
    name: "GitHub",
    hosts: ["github.com"],
    builtIn: true,
    rules: [
      {
        id: "github:command-palette",
        label: "Command palette",
        keys: ["Mod+K"],
        selectors: [
          'button[aria-label*="Command palette" i]',
          'button[data-hotkey="Meta+k,Control+k"]'
        ]
      },
      {
        id: "github:search",
        label: "Search GitHub",
        keys: ["/"],
        selectors: [
          'button[data-target="qbsearch-input.inputButton"]',
          'input[data-hotkey="/"]',
          'button[aria-label*="Search or jump to" i]'
        ]
      },
      {
        id: "github:go-code",
        label: "Go to Code",
        keys: ["G", "C"],
        selectors: ['a#code-tab', 'a[data-tab-item="code-tab"]', 'a[data-hotkey="g c"]']
      },
      {
        id: "github:go-issues",
        label: "Go to Issues",
        keys: ["G", "I"],
        selectors: ['a#issues-tab', 'a[data-tab-item="issues-tab"]', 'a[data-hotkey="g i"]']
      },
      {
        id: "github:go-pulls",
        label: "Go to Pull Requests",
        keys: ["G", "P"],
        selectors: [
          'a#pull-requests-tab',
          'a[data-tab-item="pull-requests-tab"]',
          'a[data-hotkey="g p"]'
        ]
      },
      {
        id: "github:go-actions",
        label: "Go to Actions",
        keys: ["G", "A"],
        selectors: ['a#actions-tab', 'a[data-tab-item="actions-tab"]', 'a[data-hotkey="g a"]']
      },
      {
        id: "github:new-issue",
        label: "New issue",
        keys: ["C"],
        selectors: [
          'a[href$="/issues/new/choose"]',
          'a[href$="/issues/new"]',
          'a[data-hotkey="c"]'
        ],
        urlPattern: "/issues"
      },
      {
        id: "github:file-finder",
        label: "Go to file",
        keys: ["T"],
        selectors: [
          'input[aria-label="Go to file"]',
          'a[data-hotkey="t"]',
          'button[aria-label="Go to file"]'
        ]
      },
      {
        id: "github:labels",
        label: "Edit labels",
        keys: ["L"],
        selectors: [
          'summary[data-hotkey="l"]',
          'button[data-hotkey="l"]',
          '[data-testid="sidebar-labels-section"] button'
        ]
      },
      {
        id: "github:assignees",
        label: "Edit assignees",
        keys: ["A"],
        selectors: [
          'summary[data-hotkey="a"]',
          'button[data-hotkey="a"]',
          '[data-testid="sidebar-assignees-section"] button'
        ]
      },
      {
        id: "github:milestones",
        label: "Edit milestone",
        keys: ["M"],
        selectors: [
          'summary[data-hotkey="m"]',
          'button[data-hotkey="m"]',
          '[data-testid="sidebar-milestone-section"] button'
        ]
      },
      {
        id: "github:submit-comment",
        label: "Submit comment",
        keys: ["Mod+Enter"],
        selectors: [
          'button[type="submit"][data-disable-with*="Comment" i]',
          'button[type="submit"]'
        ],
        textMatch: "/^comment$/i",
        urlPattern: "/(issues|pull)/\\d+"
      }
    ]
  },
  {
    id: "linear",
    name: "Linear",
    hosts: ["linear.app"],
    builtIn: true,
    rules: [
      {
        id: "linear:new-issue",
        label: "New issue",
        keys: ["C"],
        selectors: [
          'button[aria-label="New issue"]',
          'button[aria-label*="Create new issue" i]',
          '[data-testid="new-issue-button"]'
        ]
      },
      {
        id: "linear:command-menu",
        label: "Command menu",
        keys: ["Mod+K"],
        selectors: [
          'button[aria-label*="Command menu" i]',
          'button[aria-label*="Quick actions" i]'
        ]
      },
      {
        id: "linear:search",
        label: "Search",
        keys: ["/"],
        selectors: [
          'button[aria-label="Search"]',
          'a[href$="/search"]',
          '[data-testid="search-button"]'
        ]
      },
      {
        id: "linear:go-inbox",
        label: "Go to Inbox",
        keys: ["G", "I"],
        selectors: ['a[href*="/inbox"]', 'a[aria-label^="Inbox"]']
      },
      {
        id: "linear:go-my-issues",
        label: "Go to My Issues",
        keys: ["G", "M"],
        selectors: ['a[href*="/my-issues"]', 'a[aria-label^="My Issues"]']
      },
      {
        id: "linear:go-projects",
        label: "Go to Projects",
        keys: ["G", "P"],
        selectors: ['a[href*="/projects"]', 'a[aria-label^="Projects"]']
      },
      {
        id: "linear:filter",
        label: "Filter issues",
        keys: ["F"],
        selectors: [
          'button[aria-label="Filter"]',
          'button[aria-label*="Add filter" i]'
        ]
      },
      {
        id: "linear:set-priority",
        label: "Set priority",
        keys: ["P"],
        selectors: [
          'button[aria-label*="Priority" i]',
          'button[aria-label*="Set priority" i]'
        ]
      },
      {
        id: "linear:set-status",
        label: "Change status",
        keys: ["S"],
        selectors: [
          'button[aria-label*="Change status" i]',
          'button[aria-label*="Set status" i]'
        ]
      },
      {
        id: "linear:assign",
        label: "Assign issue",
        keys: ["A"],
        selectors: [
          'button[aria-label*="Assignee" i]',
          'button[aria-label*="Assign to" i]'
        ]
      },
      {
        id: "linear:labels",
        label: "Add label",
        keys: ["L"],
        selectors: [
          'button[aria-label*="Add label" i]',
          'button[aria-label*="Labels" i]'
        ]
      }
    ]
  },
  {
    id: "notion",
    name: "Notion",
    hosts: ["www.notion.so", "notion.so"],
    builtIn: true,
    rules: [
      {
        id: "notion:quick-find",
        label: "Quick find",
        keys: ["Mod+K"],
        selectors: [
          '.notion-sidebar-container [role="button"]',
          '[role="button"][aria-label*="Search" i]'
        ],
        textMatch: "/^search$/i"
      },
      {
        id: "notion:new-page",
        label: "New page",
        keys: ["Mod+N"],
        selectors: [
          '[role="button"][aria-label="New page"]',
          '[role="button"][aria-label*="Create a new page" i]',
          '.notion-sidebar-container [role="button"]'
        ],
        textMatch: "/^new page$/i"
      },
      {
        id: "notion:toggle-sidebar",
        label: "Toggle sidebar",
        keys: ["Mod+\\"],
        selectors: [
          '[role="button"][aria-label*="Close sidebar" i]',
          '[role="button"][aria-label*="Open sidebar" i]',
          '.notion-close-sidebar',
          '.notion-open-sidebar'
        ]
      },
      {
        id: "notion:copy-link",
        label: "Copy link",
        keys: ["Mod+L"],
        selectors: ['[role="button"][aria-label="Copy link"]', '[role="menuitem"]'],
        textMatch: "/^copy link$/i"
      },
      {
        id: "notion:comment",
        label: "Add comment",
        keys: ["Mod+Shift+M"],
        selectors: [
          '[role="button"][aria-label*="Comment" i]',
          '.notion-text-action-menu [role="button"]'
        ],
        textMatch: "/^comment$/i"
      },
      {
        id: "notion:bold",
        label: "Bold",
        keys: ["Mod+B"],
        selectors: ['[role="button"][aria-label="Bold"]']
      },
      {
        id: "notion:italic",
        label: "Italic",
        keys: ["Mod+I"],
        selectors: ['[role="button"][aria-label="Italic"]']
      },
      {
        id: "notion:inline-code",
        label: "Inline code",
        keys: ["Mod+E"],
        selectors: ['[role="button"][aria-label="Code"]', '[role="button"][aria-label="Inline code"]']
      }
    ]
  }
];
