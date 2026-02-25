# Crusher Tools

## Implemented

| Tool         | Description                                                                 |
| ------------ | --------------------------------------------------------------------------- |
| `bash`       | Execute shell commands with timeout and truncation                          |
| `file_read`  | Read files with optional offset/limit, line-numbered output                 |
| `file_edit`  | Exact string replacement in files; fails on ambiguous or missing matches    |
| `file_write` | Write or overwrite a file; creates parent directories as needed             |
| `glob`       | File pattern matching (e.g. `**/*.ts`), sorted by modification time         |
| `grep`       | Regex content search via `rg`; supports output modes, type filters, multiline |

---

## Skipped / Future Work

The following tools exist in Claude Code but are not yet implemented in Crusher.

### `web_fetch`
Fetch a URL and process its content with a prompt.  
**Why skipped:** Requires an external HTTP client and a secondary LLM call to summarize results. Non-trivial to sandbox safely.  
**To implement:** Use `node-fetch` or the built-in `fetch` API; convert HTML to markdown via `@mozilla/readability` or `turndown`; optionally summarize with a small model call.

### `web_search`
Search the web and return structured results.  
**Why skipped:** Requires a search API key (e.g. Brave Search, Serper, or Tavily). Not useful without external credentials.  
**To implement:** Add a `SEARCH_API_KEY` env var; call the chosen search API; return formatted results with titles, URLs, and snippets.

### `todo_write`
Create and manage a structured task list for the current session.  
**Why skipped:** Requires in-memory state management across turns and a display layer that shows a live task list in the terminal UI.  
**To implement:** Keep a `todos` array in the agent loop state; render it as a sidebar or inline on each step; support `pending`, `in_progress`, and `completed` states.

### `task` (sub-agent)
Launch a specialized sub-agent to handle a multi-step sub-task autonomously.  
**Why skipped:** Requires spawning a nested agent loop with its own conversation history and tool set; complex orchestration.  
**To implement:** Recursively call `runAgentLoop` with a scoped system prompt and a separate message history; return the final reply as the tool result.

### `lsp`
Interact with Language Server Protocol servers for diagnostics, hover info, go-to-definition, etc.  
**Why skipped:** Requires spawning and managing a language server process (e.g. `typescript-language-server`) and implementing the LSP JSON-RPC protocol.  
**To implement:** Use `vscode-languageclient` or a raw LSP client; start a server per language on demand; expose `hover`, `definition`, `diagnostics`, and `references` operations.

### `notebook_edit`
Edit Jupyter notebook cells (`.ipynb` files).  
**Why skipped:** Requires parsing and serializing the Jupyter notebook JSON format.  
**To implement:** Read `.ipynb` as JSON; locate the target cell by index; replace or insert cell source; write back.

### `sleep`
Pause execution for a given number of milliseconds.  
**Why skipped:** Very simple but low priority; no current use case in the basic agent loop.  
**To implement:** One-liner: `await new Promise(r => setTimeout(r, ms))`.

### `enter_worktree` / `exit_worktree`
Create or tear down an isolated git worktree for sandboxed code changes.  
**Why skipped:** Requires git worktree management and tracking which worktree the agent is currently operating in.  
**To implement:** Use `git worktree add` / `git worktree remove` via the `bash` tool; pass the worktree path into the agent config.

### `enter_plan_mode` / `exit_plan_mode`
Switch the agent into a read-only planning mode, then present the plan for user approval before executing.  
**Why skipped:** Requires a UI concept of "modes" that changes which tools are available and adds an approval gate.  
**To implement:** Add a `mode: 'plan' | 'execute'` flag to agent state; in plan mode, disable all write/bash tools; add a plan approval prompt before switching back to execute mode.

### `computer` (browser automation)
Control a Chrome browser using the Chrome DevTools Protocol for UI testing and web automation.  
**Why skipped:** Requires a running Chrome instance and CDP client (e.g. Playwright or Puppeteer). Significant infrastructure overhead.  
**To implement:** Integrate Playwright; expose actions like `navigate`, `click`, `type`, `screenshot`, `snapshot` as sub-operations of this tool.

### Team tools (`send_message`, `teammate`, `team_delete`)
Coordinate multiple parallel agent instances (a "swarm") working on the same task.  
**Why skipped:** Requires a multi-process coordination layer, shared task queues, and inter-agent messaging.  
**To implement:** Use worker threads or child processes; implement a message bus (e.g. via `node:worker_threads` `MessageChannel` or a Redis queue); give each agent a unique ID and a shared todo list.
