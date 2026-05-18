import test from "node:test";
import assert from "node:assert";

// Mock minimal state for testing query functions
const mockState = {
  workspaces: [
    { id: "work", name: "Work", icon: "W", color: "#2f80ed", backgroundColor: "transparent" },
    { id: "personal", name: "Personal", icon: "P", color: "#fff", backgroundColor: "transparent" }
  ],
  activeWorkspaceId: "work",
  appsByWorkspace: {
    work: [
      { id: "gmail", name: "Gmail", url: "https://mail.google.com", color: "#d94f43", hidden: false, cachable: false },
      { id: "github", name: "GitHub", url: "https://github.com", color: "#24292f", hidden: false, cachable: false }
    ],
    personal: [
      { id: "notion", name: "Notion", url: "https://notion.so", color: "#111", hidden: false, cachable: false }
    ]
  },
  activeAppByWorkspace: { work: "gmail", personal: "notion" },
  tabsByApp: {
    gmail: [{ id: "gmail-1", title: "Inbox", url: "https://mail.google.com", secret: false, muted: false, pinned: false }],
    github: [{ id: "github-1", title: "Explore", url: "https://github.com", secret: false, muted: false, pinned: false }],
    notion: [{ id: "notion-1", title: "Dashboard", url: "https://notion.so", secret: false, muted: false, pinned: false }]
  },
  showHiddenApps: false,
  hideCachableApps: false,
  secretsHidden: false
};

// Rebuild derived indices (mimics app.js logic)
function rebuildDerived(S) {
  const D = {
    appById: new Map(),
    workspaceById: new Map(),
    workspaceIdByAppId: new Map(),
    tabById: new Map()
  };

  S.workspaces.forEach((workspace) => {
    D.workspaceById.set(workspace.id, workspace);
    (S.appsByWorkspace[workspace.id] || []).forEach((app) => {
      D.appById.set(app.id, app);
      D.workspaceIdByAppId.set(app.id, workspace.id);
    });
  });
  Object.values(S.tabsByApp || {}).forEach((tabs) => {
    tabs.forEach((tab) => D.tabById.set(tab.id, tab));
  });

  return D;
}

const D = rebuildDerived(mockState);
const S = mockState;

// Query functions
function findApp(id) { return D.appById.get(id); }
function findWorkspace(id) { return D.workspaceById.get(id); }
function findWorkspaceForApp(appId) { return D.workspaceIdByAppId.get(appId); }
function findTabById(tabId) { return D.tabById.get(tabId) || null; }

test("findApp returns correct app", () => {
  assert.equal(findApp("gmail")?.name, "Gmail");
  assert.equal(findApp("github")?.name, "GitHub");
  assert.equal(findApp("notion")?.name, "Notion");
});

test("findApp returns undefined for missing app", () => {
  assert.equal(findApp("nonexistent"), undefined);
});

test("findWorkspace returns correct workspace", () => {
  assert.equal(findWorkspace("work")?.name, "Work");
  assert.equal(findWorkspace("personal")?.name, "Personal");
});

test("findWorkspaceForApp maps apps to workspaces", () => {
  assert.equal(findWorkspaceForApp("gmail"), "work");
  assert.equal(findWorkspaceForApp("github"), "work");
  assert.equal(findWorkspaceForApp("notion"), "personal");
});

test("findWorkspaceForApp returns undefined for missing app", () => {
  assert.equal(findWorkspaceForApp("nonexistent"), undefined);
});

test("findTabById returns correct tab", () => {
  assert.equal(findTabById("gmail-1")?.title, "Inbox");
  assert.equal(findTabById("notion-1")?.title, "Dashboard");
});

test("findTabById returns null for missing tab", () => {
  assert.equal(findTabById("nonexistent"), null);
});

test("rebuildDerived maintains consistency", () => {
  // Add a new app and rebuild
  const S2 = JSON.parse(JSON.stringify(S));
  S2.appsByWorkspace.work.push({ id: "slack", name: "Slack", url: "https://slack.com", color: "#4a154b", hidden: false, cachable: false });
  const D2 = rebuildDerived(S2);

  assert.equal(D2.appById.get("slack")?.name, "Slack");
  assert.equal(D2.workspaceIdByAppId.get("slack"), "work");
});
