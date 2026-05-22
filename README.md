# Boss Bot — BOSS直聘自动化求职机器人

BOSS直聘自动化求职工具，专为 Claude Code 设计的 skill。可在 zhipin.com 上搜索远程开发岗位，阅读职位描述，根据简历自动生成个性化介绍消息，并通过 BOSS直聘聊天系统自动发送。

## 演示

一次典型的自动化求职流程：

```
搜索 → 提取岗位列表 → 读取职位详情 → 匹配度分析 → 生成消息 → 自动发送
  ↓         ↓              ↓              ↓            ↓           ↓
5城市     75+岗位        JD解析        简历匹配      个性化文案   一键触达
```

## 特性

- **多城市并行搜索** — 支持北京/上海/广州/深圳/杭州/成都等城市代码，一键批量搜索
- **Vue-safe 点击** — 专门处理 BOSS直聘 Vue.js 事件委托机制，绕过 `.click()` 失效问题
- **智能岗位匹配** — 基于简历技能自动评估岗位匹配度（AI/LLM > 后端 > 全栈 > 前端）
- **个性化消息生成** — 根据 JD 和简历自动撰写 150-250 字针对性介绍
- **批量处理** — 支持多岗位连续发送，每城市处理 5-10 个最相关职位
- **ContentEditable 适配** — 正确处理 BOSS直聘聊天输入框（`[contenteditable=true]` DIV，非 textarea）
- **投递去重** — 记录所有已投递岗位到 `applied-jobs.json`，自动跳过重复职位，永不重复投递

## 前置条件

### 方式一：Claude Code Skill（推荐）

将此 skill 安装到 Claude Code：

```bash
# 克隆仓库
git clone https://github.com/owlteam990/boss-bot.git ~/.claude/skills/boss-bot

# 或直接放入 skills 目录
cp -r boss-bot ~/.claude/skills/boss-bot
```

在 Claude Code 中通过 `/boss-bot` 命令调用。

### 方式二：独立脚本

也可直接使用脚本 + kimi-webbridge API 的方式运行。

### 安装 kimi-webbridge

kimi-webbridge 是浏览器自动化守护进程，本工具通过它控制真实浏览器（保留登录状态）。

```bash
# 安装
curl -fsSL https://kimi-web-img.moonshot.cn/webbridge/install.sh | bash

# 启动守护进程
~/.kimi-webbridge/bin/kimi-webbridge &

# 验证
curl -s http://127.0.0.1:10086/health
```

> **注意**：kimi-webbridge 必须在 `http://127.0.0.1:10086` 运行，且浏览器需要已登录 BOSS直聘账号。

### 依赖

- **Python 3** — 用于构建 JSON 请求和传递多行 JS 脚本
- **curl** — 与 kimi-webbridge API 通信
- **Chrome 浏览器** — 由 kimi-webbridge 自动控制

## 使用方式

### 在 Claude Code 中使用

```
/boss-bot 查找北上广深，支持远程办公的AI开发岗位
```

Claude Code 会自动：
1. 搜索指定城市的岗位
2. 分析职位描述
3. 根据 `references/message-templates.md` 中的简历信息匹配
4. 生成并发送个性化消息

### 自定义简历

编辑 `references/message-templates.md`，替换其中的简历要点：

```markdown
## User Resume Profile

- 你的工作年限和核心技能
- 你擅长的技术栈
- 你的项目经验亮点
- ...
```

### 城市代码

| 城市 | Code | 城市 | Code |
|------|------|------|------|
| 全国 | 100010000 | 深圳 | 101280600 |
| 北京 | 101010100 | 杭州 | 101210100 |
| 上海 | 101020100 | 成都 | 101270100 |
| 广州 | 101280100 | | |

## 工作原理

### 核心流程

```
1. Navigate  → 打开搜索页 (curl → kimi-webbridge)
2. Evaluate  → 提取岗位列表 (DOM 解析)
3. Vue-Click → 打开职位详情 (mousedown+mouseup+click)
4. Evaluate  → 读取 .job-detail-body
5. Match     → AI 匹配简历 vs JD
6. Generate  → 撰写个性化消息 (150-250字)
7. Vue-Click → 点击 "立即沟通"
8. Navigate  → 进入聊天页面
9. Vue-Click → 打开对应对话
10. Fill     → 填写 [contenteditable=true]
11. Click    → 发送消息
```

### 架构

```
SKILL.md           — Claude Code skill 定义，包含完整自动化指令
scripts/
  vue-click.js     — Vue事件安全点击 (mousedown→mouseup→click)
  extract-jobs.js  — 岗位列表提取 & 详情读取 & 元素查找
  chat-send.js     — 聊天页面对话打开 & 消息发送
references/
  boss-patterns.md   — DOM结构参考 & 常见错误表
  message-templates.md — 简历模板 & 消息模板 (可自定义)
```

### 关键技术点

**Vue.js 事件委托问题**：BOSS直聘基于 Vue.js，简单的 `.click()` 不会触发 Vue 的事件处理器。必须使用完整的鼠标事件序列：

```javascript
var r = el.getBoundingClientRect();
var cx = r.left + r.width / 2;
var cy = r.top + r.height / 2;
var opts = { bubbles: true, cancelable: true, view: window, clientX: cx, clientY: cy, button: 0 };
el.dispatchEvent(new MouseEvent("mousedown", opts));
el.dispatchEvent(new MouseEvent("mouseup", opts));
el.dispatchEvent(new MouseEvent("click", opts));
```

**ContentEditable 输入框**：聊天输入框是 `[contenteditable=true]` 的 DIV，不是 textarea，需要用 fill action 的特殊处理。

## 常见问题

| 问题 | 原因 | 解决方案 |
|------|------|----------|
| `.click()` 无效 | Vue 事件委托 | 使用 `vueClick()` 函数 |
| 消息填入失败 | 使用了 textarea 选择器 | 改用 `[contenteditable=true]` |
| 发送按钮无响应 | 按钮处于 disabled 状态 | 检查 `className.indexOf("disabled")` |
| "与您进行过沟通的Boss..." | 对话未打开 | 先 Vue-click `.friend-content` |
| Zsh glob 扩展报错 | `[class*=...]` 被 Zsh 解析 | 使用 python3 构建 JSON |

## 文件结构

```
boss-bot/
├── SKILL.md                       # Claude Code skill 定义文件
├── README.md                      # 本文件
├── .gitignore
├── applied-jobs.json              # 已投递岗位记录（自动去重）
├── scripts/
│   ├── vue-click.js               # Vue-safe 点击工具
│   ├── extract-jobs.js            # 岗位提取与详情读取
│   ├── chat-send.js               # 聊天发送工具
│   └── tracker.js                 # 投递记录追踪与去重
├── references/
│   ├── boss-patterns.md           # DOM 模式参考
│   └── message-templates.md       # 简历与消息模板
└── assets/
```

## 安全声明

本工具仅用于自动化求职流程，使用用户自己的浏览器和已登录的 BOSS直聘账号。不会收集或上传任何个人数据。所有操作在本地浏览器中完成。

## License

MIT
