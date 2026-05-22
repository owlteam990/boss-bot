---
name: boss-bot
description: >
  BOSS直聘自动化求职机器人。在 zhipin.com 上搜索远程开发工作，阅读职位描述，
  根据用户简历生成个性化介绍消息，并通过 BOSS直聘聊天系统自动发送。
  使用 kimi-webbridge 浏览器自动化工具（需已在 http://127.0.0.1:10086 运行）。
  触发场景：(1) 在Boss直聘上搜索工作 (2) 批量发送求职消息 (3) 自动化求职流程
  (4) 根据简历和JD生成个性化沟通内容 (5) /boss-bot 命令
---

# Boss Bot — BOSS直聘自动化求职

## 前置条件

kimi-webbridge daemon 必须在 `http://127.0.0.1:10086` 运行。如未运行:

```bash
curl -fsSL https://kimi-web-img.moonshot.cn/webbridge/install.sh | bash
~/.kimi-webbridge/bin/kimi-webbridge &
```

验证: `curl -s http://127.0.0.1:10086/health`

## 城市代码

| 城市 | Code |
|------|------|
| 全国 | 100010000 |
| 北京 | 101010100 |
| 上海 | 101020100 |
| 广州 | 101280100 |
| 深圳 | 101280600 |

搜索 URL: `https://www.zhipin.com/web/geek/job?city={CODE}&query={KEYWORD}`

## 核心原则: Vue Click (最重要)

BOSS直聘是 Vue.js 应用。**简单 `.click()` 不会触发 Vue 事件处理器。** 必须使用完整鼠标事件序列 (mousedown → mouseup → click) 并附带元素坐标:

```javascript
(function(){
  var el = /* 目标元素 */;
  var r = el.getBoundingClientRect();
  var cx = r.left + r.width / 2;
  var cy = r.top + r.height / 2;
  var opts = {bubbles:true, cancelable:true, view:window, clientX:cx, clientY:cy, button:0};
  el.dispatchEvent(new MouseEvent("mousedown", opts));
  el.dispatchEvent(new MouseEvent("mouseup", opts));
  el.dispatchEvent(new MouseEvent("click", opts));
})()
```

脚本文件 `scripts/vue-click.js` 封装了 `vueClick()` 和 `vueClickByText()` 函数。

## 关键 DOM 结构

- **聊天输入框**: `[contenteditable=true]` DIV — **不是 textarea!**
- **发送按钮**: `BUTTON.btn-v2.btn-sure-v2.btn-send`
- **职位列表**: `a.job-name` 链接
- **职位详情面板**: `.job-detail-body`
- **立即沟通按钮**: `A.op-btn.op-btn-chat`
- **消息列表联系人**: `.friend-content`

详见 `references/boss-patterns.md` 的完整 DOM 模式和常见错误表。

## 单个职位的完整处理流程

```
1. 导航到搜索结果页
2. 获取职位列表 (evaluate → listDevJobs())
3. 读取 applied-jobs.json，过滤已投递岗位
4. Vue-click 职位 → 打开详情面板
5. 读取 .job-detail-body → 获取职位描述
6. 检查 href 是否已投递（双重检查，防止误投）
7. Vue-click "立即沟通" (A.op-btn-chat)
8. 导航到 https://www.zhipin.com/web/geek/chat
9. Vue-click .friend-content → 打开第一条对话
10. fill [contenteditable=true] → 填写消息
11. evaluate → 点击发送按钮 (BUTTON.btn-send)
12. 将岗位信息写入 applied-jobs.json（记录已投递）
```

### Step 1: 搜索

```bash
curl -s -X POST http://127.0.0.1:10086/command \
  -H 'Content-Type: application/json' \
  -d '{"action":"navigate","args":{"url":"https://www.zhipin.com/web/geek/job?city=101010100&query=远程开发"},"session":"boss-search"}'
```

等待 2 秒后用 evaluate 获取职位列表或 snapshot 获取可交互元素。

### Step 2: 点击职位, 读取描述

多行 JS 脚本必须通过 python3 subprocess 传递（直接嵌入 python3 -c 会导致换行符语法错误）。已验证的工作模式：

### Step 2: 点击职位, 读取描述

```bash
SKILL_DIR="/path/to/boss-bot"
sleep 2  # 等待页面加载

# 2a. 点击职位 (Vue-safe)
python3 -c "
import json, subprocess
with open('$SKILL_DIR/scripts/extract-jobs.js') as f:
    code = f.read()
code += \"; clickJobByName('职位名称');\"
payload = json.dumps({'action':'evaluate','args':{'code':code},'session':'boss-search'})
result = subprocess.run(['curl','-s','-X','POST','http://127.0.0.1:10086/command',
  '-H','Content-Type: application/json','-d',payload], capture_output=True, text=True)
print(result.stdout)
"

# 2b. 获取职位描述
sleep 2
python3 -c "
import json, subprocess
code = \"(function(){var b=document.querySelector('.job-detail-body');return b?b.textContent.trim().substring(0,5000):'NONE';})()\"
payload = json.dumps({'action':'evaluate','args':{'code':code},'session':'boss-search'})
result = subprocess.run(['curl','-s','-X','POST','http://127.0.0.1:10086/command',
  '-H','Content-Type: application/json','-d',payload], capture_output=True, text=True)
print(result.stdout)
"
```

### Step 3: 点击立即沟通

```bash
python3 -c "
import json, subprocess
with open('$SKILL_DIR/scripts/vue-click.js') as f:
    code = f.read()
code += \"; vueClickByText('立即沟通','A');\"
payload = json.dumps({'action':'evaluate','args':{'code':code},'session':'boss-search'})
result = subprocess.run(['curl','-s','-X','POST','http://127.0.0.1:10086/command',
  '-H','Content-Type: application/json','-d',payload], capture_output=True, text=True)
print(result.stdout)
"
```

### Step 4: 导航到聊天并打开对话

```bash
sleep 1
curl -s -X POST http://127.0.0.1:10086/command \
  -H 'Content-Type: application/json' \
  -d '{"action":"navigate","args":{"url":"https://www.zhipin.com/web/geek/chat"},"session":"boss-msg"}'

sleep 2
python3 -c "
import json, subprocess
with open('$SKILL_DIR/scripts/chat-send.js') as f:
    code = f.read()
code += '; openFirstConversation();'
payload = json.dumps({'action':'evaluate','args':{'code':code},'session':'boss-msg'})
result = subprocess.run(['curl','-s','-X','POST','http://127.0.0.1:10086/command',
  '-H','Content-Type: application/json','-d',payload], capture_output=True, text=True)
print(result.stdout)
"
```

### Step 5: 填写并发送消息

```bash
MSG="您好，看到贵司在招..."
python3 -c "
import json, subprocess
payload = json.dumps({'action':'fill','args':{'selector':'[contenteditable=true]','value':'$MSG'},'session':'boss-msg'})
result = subprocess.run(['curl','-s','-X','POST','http://127.0.0.1:10086/command',
  '-H','Content-Type: application/json','-d',payload], capture_output=True, text=True)
print('fill:', result.stdout)
"

sleep 0.5
python3 -c "
import json, subprocess
with open('$SKILL_DIR/scripts/chat-send.js') as f:
    code = f.read()
code += '; clickSendButton();'
payload = json.dumps({'action':'evaluate','args':{'code':code},'session':'boss-msg'})
result = subprocess.run(['curl','-s','-X','POST','http://127.0.0.1:10086/command',
  '-H','Content-Type: application/json','-d',payload], capture_output=True, text=True)
print(result.stdout)
"
```

## 撰写个性化消息

阅读职位描述后，根据用户简历撰写针对性介绍。参考 `references/message-templates.md` 的模板和完整简历信息。

**撰写规则:**
- 称呼对方姓名（如从详情中提取到）
- 提及具体职位名和公司业务方向
- 选择 3-4 个最相关的技能/经验做匹配
- 强调远程合作意愿和时间灵活性
- 控制在 150-250 字

**用户关键技能 (按匹配优先级):**
1. Python/Node.js 全栈 (10年+)
2. LangChain/RAG/AI Agent
3. Coze/Dify AI 开发平台
4. React/Vue 前端
5. MySQL/Redis/MongoDB
6. Docker/K8s 容器化
7. AI 编程工具 (Claude Code) 提效 3-5x

## 批量处理策略

1. **每次运行前**先读取 `applied-jobs.json`，后续只用 `filterNewJobs()` 返回的新岗位
2. 优先处理最匹配的职位 (AI > 后端 > 全栈 > 前端)
3. 按城市顺序: 北京 → 上海 → 广州 → 深圳
4. 每城市处理 5-10 个最相关职位
5. 只对有明确"远程"标签的开发岗位发消息
6. 跳过非技术岗
7. **每发送成功一条，立即写入 `applied-jobs.json`**，防止进程中断导致重复投递

## 投递记录与去重

已投递的岗位记录在 `applied-jobs.json`，格式如下：

```json
[
  {
    "name": "AI产品工程师-远程办公",
    "href": "/job_detail/412af0472cb14f8e0nZ62ty-EltT.html",
    "company": "敬衡",
    "appliedAt": "2026-05-22T11:48:00.000Z"
  }
]
```

以 `href` 作为唯一键判断是否投过。

### 步骤 2.5: 过滤已投递岗位

搜索出岗位列表后，先读取 `applied-jobs.json`，过滤掉已投递的：

```bash
SKILL_DIR="/path/to/boss-bot"

# 读取已投递记录
APPLIED=$(cat "$SKILL_DIR/applied-jobs.json")

# 在 evaluate 中调用 filterNewJobs
python3 -c "
import json, subprocess
with open('$SKILL_DIR/scripts/extract-jobs.js') as f:
    code = f.read()
with open('$SKILL_DIR/scripts/tracker.js') as f:
    code += f.read()
code += \"; filterNewJobs(listDevJobs(), $APPLIED);\"
payload = json.dumps({'action':'evaluate','args':{'code':code},'session':'boss-search'})
result = subprocess.run(['curl','-s','-X','POST','http://127.0.0.1:10086/command',
  '-H','Content-Type: application/json','-d',payload], capture_output=True, text=True)
print(result.stdout)
"
```

### 步骤 12: 发送成功后记录

消息发送成功后，将岗位信息追加到 `applied-jobs.json`。**不要在 bash 中用 sed/jq 拼接 JSON**，而是读取原文件、构造新数组、整文件写入：

```bash
SKILL_DIR="/path/to/boss-bot"

python3 -c "
import json
data = json.load(open('$SKILL_DIR/applied-jobs.json'))
data.append({
    'name': '岗位名称',
    'href': '/job_detail/xxx.html',
    'company': '公司名',
    'appliedAt': '$(date -u +%Y-%m-%dT%H:%M:%SZ)'
})
json.dump(data, open('$SKILL_DIR/applied-jobs.json', 'w'), ensure_ascii=False, indent=2)
print('recorded')
"
```

### 去重检查（发送前确认）

在点击"立即沟通"之前，可通过 href 检查是否已投递。`scripts/tracker.js` 提供：

- `isApplied(href, existingData)` — 检查单条
- `filterNewJobs(jobsJson, existingData)` — 批量过滤
- `appliedSummary(jobsJson, existingData)` — 统计摘要
- `markAppliedEntry(name, href, company, existingData)` — 生成更新后的数据

## 常见错误速查

| 错误 | 原因 | 修复 |
|------|------|------|
| `.click()` 无效 | Vue 事件委托 | 用 mousedown/mouseup/click 序列 |
| `fill: Uncaught` | 用了 textarea 选择器 | 改用 `[contenteditable=true]` |
| 消息没发出去 | 按钮 disabled | 检查 `el.className.indexOf("disabled")<0` |
| "Boss都会在左侧列表中显示" | 对话未打开 | 必须先 Vue-click `.friend-content` |

## Bash 注意事项

1. **Zsh glob 扩展**: `[class*=...]` 会被 Zsh 扩展。始终通过 python3 构建 JSON。
2. **多行 JS 脚本**: 不能直接嵌入 `python3 -c` 单行字符串。必须使用 python3 subprocess 模式（如上示例），或 read file + 拼接。
3. **用 `python3` 而非 `python`**: macOS 可能没有后者。
4. **已验证的工作流**: 所有代码示例均经过真实 BOSS直聘页面测试。
