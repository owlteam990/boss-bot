# BOSS直聘 Automation Patterns

## kimi-webbridge API

All browser interactions use the kimi-webbridge daemon at `http://127.0.0.1:10086/command`.

Core actions: `navigate`, `snapshot`, `click`, `fill`, `evaluate`, `screenshot`

Session parameter maps to a browser tab group. Use consistent session names:
- `boss-search`: search results browsing
- `boss-detail`: job detail viewing
- `boss-msg`: chat / messaging

## City Codes for Search URL

```
全国    = 100010000
北京    = 101010100
上海    = 101020100
广州    = 101280100
深圳    = 101280600
杭州    = 101210100
成都    = 101270100
```

Search URL pattern:
```
https://www.zhipin.com/web/geek/job?city={code}&query={urlencoded_query}
```

Common queries: 远程开发, 远程 Python, 远程全栈, 远程AI

## Vue.js Event System (CRITICAL)

BOSS直聘 is built with Vue.js. **Simple `.click()` does NOT trigger Vue event handlers.**

**Always use this pattern for clicks:**

```javascript
(function(){
  var el = /* find element */;
  var r = el.getBoundingClientRect();
  var cx = r.left + r.width / 2;
  var cy = r.top + r.height / 2;
  var opts = { bubbles: true, cancelable: true, view: window, clientX: cx, clientY: cy, button: 0 };
  el.dispatchEvent(new MouseEvent("mousedown", opts));
  el.dispatchEvent(new MouseEvent("mouseup", opts));
  el.dispatchEvent(new MouseEvent("click", opts));
})()
```

## Page Structure

### Search Results Page
- URL: `https://www.zhipin.com/web/geek/jobs?city=...&query=...`
- Job list items: `a.job-name` elements
- Clicking a job opens a right-side detail panel
- Detail panel classes: `.job-detail-container`, `.job-detail-body`, `.job-detail-header`
- "立即沟通" button: `A.op-btn.op-btn-chat` (visible in detail panel)

### Chat Page
- URL: `https://www.zhipin.com/web/geek/chat`
- Conversation list on the left sidebar
- Each conversation: `.friend-content` elements (click to open)
- **Chat input: `[contenteditable=true]` DIV — NOT textarea!**
- Hidden textarea with class `input` exists but is NOT the chat input
- Send button: `BUTTON.btn-v2.btn-sure-v2.btn-send`
- After sending, button gets `disabled` class temporarily (normal)

### Chat Input (Fill Action)

Use kimi-webbridge `fill` with contenteditable selector:

```bash
curl -s -X POST http://127.0.0.1:10086/command \
  -H 'Content-Type: application/json' \
  -d '{"action":"fill","args":{"selector":"[contenteditable=true]","value":"<message>"},"session":"boss-msg"}'
```

Response: `{"ok":true,"data":{"mode":"contenteditable","success":true,"tag":"DIV"}}`

## Message Sending Pipeline

The complete pipeline for each job:

1. **Navigate** to search URL with city code
2. **Snapshot/evaluate** to find job listings
3. **Click job** (Vue-safe) to open detail panel
4. **Evaluate** to read `.job-detail-body` for job description
5. **Click "立即沟通"** (Vue-safe on A.op-btn-chat)
6. **Navigate** to `https://www.zhipin.com/web/geek/chat`
7. **Open first conversation** (Vue-click `.friend-content`)
8. **Fill message** via `fill` on `[contenteditable=true]`
9. **Click send** via evaluate on `BUTTON.btn-send`

## Common Errors & Fixes

| Error | Cause | Fix |
|---|---|---|
| `.click()` does nothing | Vue event delegation | Use full mousedown/mouseup/click sequence |
| `fill: Uncaught` | Wrong selector (textarea) | Use `[contenteditable=true]` |
| Textarea value set but not sent | Hidden textarea, not the real input | Use contenteditable div |
| Button click does nothing | Button is disabled | Wait or skip disabled buttons |
| Conversation not opening | Wrong click target | Click `.friend-content`, not the parent |
| "与您进行过沟通的Boss都会在左侧列表中显示" | No conversation selected | Must click `.friend-content` first |

## Bash pitfalls

When passing JS to kimi-webbridge evaluate, Zsh expands `[class*=...]` as globs.
Always write JS to a temp file or use python3 to build the JSON:

```bash
curl ... -d "$(python3 -c "import json; print(json.dumps({...}))")"
```
