# M0–M1 验收记录

> 验收日期：2026-12-19（Asia/Shanghai）
> 验收范围：只到 M1；M2–M4 按规格留白，不参与通过/不通过判定。
> 环境：Windows、Node.js v24.19.0、npm 11.17.0、本机 Microsoft Edge（headless，经临时安装的 `playwright-core` 驱动）。
> 说明：本机自动化环境的系统临时目录不允许写入，因此运行 npm 缓存、Vitest 临时目录和浏览器验收时，把缓存/TEMP 指向了工作区内的 `.npm-cache/` 与 `.tmp/`（均在 `.gitignore` 中，不属于项目依赖或产物）。项目脚本本身没有写死这些路径；普通个人电脑直接执行 `npm install` / `npm run test` 即可。临时浏览器验收脚本也不属于交付依赖。

## 1. 命令结果

| 命令 | 结果 | 备注 |
| --- | --- | --- |
| `npm run test` | ✅ 6 个测试文件、125 条用例全绿（约 2s） | `vitest run`；M1 最终代码 |
| `npm run typecheck` | ✅ 无报错 | `tsc --noEmit`，strict |
| `npm run build` | ✅ 成功（约 3.4s） | `tsc --noEmit && vite build`；`dist/index.html` 0.75 kB、CSS 49.64 kB（gzip 10.17 kB）、JS 243.28 kB（gzip 76.20 kB） |
| `npm run dev` | ✅ 启动并响应 200 | 实际地址 `http://127.0.0.1:5173/` |
| `npm run preview` | ✅ 启动并响应 200 | 实际地址 `http://127.0.0.1:4173/`；生产构建验收用 |
| `npm ls --depth=0` | ✅ 仅允许的依赖 | 运行时 `react@19.2.9`、`react-dom@19.2.9`；开发 `vite@7.3.8`、`typescript@5.9.3`、`vitest@3.2.7`、`@types/react@19.3.4`、`@types/react-dom@19.3.0` |

生产构建 `dist/index.html` 里的脚本、样式、favicon 都是 `./` 相对路径，可直接放到 GitHub Pages 的任意子路径。

## 2. 对照验收标准

| # | 验收项 | 本轮结果 |
| --- | --- | --- |
| 1 | dev / build / test / 无 TS 报错 | ✅ 实跑通过，见上表 |
| 2 | 首次引导、校验、刷新保留、清空回引导 | ✅ Edge 实测：字段级中文错误并聚焦；合法提交进周历；刷新后仍在周历；清空 localStorage 刷新回到引导；损坏数据有中文警告且提交前不覆盖原 key |
| 3 | 格子数、当前周索引、本周范围、年龄/已活天数、周一起始、跨月跨年闰年 | ✅ 单测 + 浏览器一致。参考样例：生日 2004-03-15，今天 2026-12-19 → 4,420 格（1,187 已走过 + 1 本周 + 3,232 未来）、当前周索引 1187、正在第 1,188 周、本周 2026-12-14—12-20、22 岁、已出生 8,314 天 |
| 4 | （M2 起）真实记录 | ⏸ 不适用；M1 按规格只做抽屉 7 天占位，无表单、`logs` 为 `{}` |
| 5 | （M2 起）抽屉真实记录与同步 | ⏸ 不适用；本轮已验证抽屉 7 天与所点周严格一致 |
| 6 | （M3 起）统计与 fixture | ⏸ 不适用；本轮无统计面板 |
| 7 | （M4 起）导出/导入/清空 | ⏸ 不适用；设置内三个按钮禁用、标注“即将开放”，并有说明 |
| 8 | （M4 起）分享卡 PNG | ⏸ 不适用 |
| 9 | 360px 无页面溢出、键盘可操作、对比度、减少动效 | ✅ 见下文“响应式/无障碍”；三档 `documentElement.scrollWidth === clientWidth`；模态焦点循环/Esc/焦点归还/方向键周历均通过；关键文字对比度 ≥4.5:1；`prefers-reduced-motion: reduce` 下动画计算值为 `none`、过渡为 `0s`，本周仍有静态描边与圆点 |
| 10 | 无外部请求、无 console error、无多余依赖 | ✅ 开发模式观察 175 个请求、生产预览 20 个请求，全部同源本地；外部请求 `[]`；console error `[]`；page error `[]`；依赖见上表 |
| 11 | 中文 README 与 GitHub Pages 工作流 | ✅ README 含简介、功能、运行、测试、构建部署、Settings→Pages 选择 GitHub Actions、数据模型、隐私、已知限制、路线；Actions 工作流 `push main` + `workflow_dispatch` → `npm ci` → test → build → 上传 `dist` → 部署 Pages；5 个 action 的 major tag 已通过 GitHub API 确认存在。**尚未在真实 GitHub 仓库远端执行** |

## 3. 真实浏览器验收（36 组断言）

脚本在 1280×900、768×1024、360×800 视口，`locale=zh-CN`、`timezoneId=Asia/Shanghai` 下运行；同一套断言在开发服务器和最终生产预览上均全绿。以下为分组摘要。

### 1) 首次引导校验

- 空出生日期点提交：字段旁出现“请选择出生日期。”，`aria-invalid=true`，焦点落到出生日期字段，localStorage 仍为空。
- 未来出生日期：“出生日期不能晚于今天。”
- 1970-01-01 出生 + 预期 50： “预期寿命需要大于你已活满的年龄（56 岁）。”
- 预期寿命 49：“预期寿命请输入 50 到 120 之间的整数。”
- 三个习惯全部留空：“至少保留一个习惯，留空的项目会被忽略。”
- 合法提交（2004-03-15、85、早起、运动、第三项留空）：进入周历。

### 2) 首屏数据与持久化

- `localStorage` 只有一个 key：`life-viz:v1`。
- `schemaVersion=1`、`showFuture=true`、`onboarded=true`、`logs={}`；留空的第三个习惯没有写入，前两个保持稳定 id `habit-morning` / `habit-exercise`。
- 顶部标题“你已走过 1,187 周，正在第 1,188 周。”；年龄 22 岁；已出生 8,314 天；本周 `12.14 — 12.20`。
- `.week-cell` 共 4,420；已走过 1,187；本周 1；未来 3,232；年龄刻度 85 行（0 岁…84 岁，十年加重）；整张网格只有一个 `tabindex="0"`。
- 页面正文不出现“还剩/剩余多少/倒计时”。

### 2b) 定位本周

- 桌面：点击「定位本周」后页面滚动到当前周（scrollY≈646），焦点落在第 1,188 周格子，格子完整位于视口内。
- 360px：点击「定位本周」后 `.calendar-scroller.scrollLeft` 约 468，当前格在横向滚动容器与页面视口内均完整可见，`documentElement.scrollWidth` 仍为 360。

### 3) 周详情抽屉

- 点已走过周索引 1186：标题“12 月 7 日 — 12 月 13 日”，状态“已走过”，7 行严格为周一 12/7 到周日 12/13；焦点进入对话框，`body` 滚动被锁定。
- Esc 关闭：抽屉移除，焦点回到索引 1186 的周格，页面滚动恢复。
- 点本周 1187：标题“12 月 14 日 — 12 月 20 日”，状态“本周”，7 行；周六 12/19 行带“今天”、暖底色和左强调线，正文“今天，正等着被你记下”“记录功能即将开放”；周日行“这一天还没到来”；无输入控件。
- 点第 0 周：标题“3 月 15 日 — 3 月 21 日”，范围“2004 年 3 月 15 日 — 2004 年 3 月 21 日”，7 行。
- 点未来周 1188：状态“未来”，零个 `.day-row`，正文“这一周还没到来”与“2026 年 12 月 21 日 — 2026 年 12 月 27 日”，无“还剩/剩余/倒计时”；点击遮罩关闭后焦点回到索引 1188 的格子。

### 4) 键盘导航与 roving tabindex

- 焦点从 1187 开始：→ 1188；↓ 1240；← 1239；↑ 1187；End 1195；Home 1144；PageDown 1404；PageUp 1144；期间 `.life-grid [tabindex="0"]` 始终只有 1 个。
- Enter 打开当前周抽屉；Esc 关闭后焦点回到原格；空格再次打开，Esc 关闭。

### 5) 只看已走过（持久化、遮挡、键盘与性能）

- 打开开关：立即写入 `showFuture=false`，仍是一个 key，`logs` 不变，DOM 仍有 4,420 个格子。
- 未来区域由两块绝对定位的纸色遮罩覆盖；验证 1188、2000、4419 三个未来格中心都落在遮罩矩形内，1188 处的鼠标命中元素是遮罩而不是周格；当前周仍可见。
- 只看已走过时：在 1187 上 → / ↓ 均停在 1187；← 到 1186 后 → 回到 1187，焦点不会进入未来格。
- 关闭开关：`showFuture=true` 写回，遮罩 `visibility:hidden; opacity:0; pointer-events:none`，索引 1188 可再次被命中。

### 6) 刷新后数据保留

- 刷新页面：不再出现引导，直接是周历，摘要仍为 1,187 / 1,188，4,420 格，设置保持。

### 7) 设置对话框

- 初始值：2004-03-15、85、习惯 早起 / 运动 / 空位；`默认显示未来周` 为开；导出/导入/清空三个按钮均 `disabled`；可见隐私声明与“版本 0.1.0 · M1 预览”；焦点进入对话框。
- 改出生日期后点取消：关闭对话框，已保存数据不变，焦点回到“打开设置”按钮；再打开是原值。
- 保存非法值（预期寿命 49 / 年龄 56 而预期 50 / 三个习惯全清空）：错误就地显示，对话框不关闭，焦点落到首个出错字段，存储仍保持旧值。
- 合法保存：习惯 1 改名“早点起”保留 `habit-morning`；新填的“阅读”获得新 id（不是曾被丢弃的 `habit-reading`）；`默认显示未来周` 关 → 保存后 toast“设置已保存。”、抽屉关闭、焦点回到设置按钮、周历立即隐藏未来区、存储 `showFuture=false`。
- 再打开设置：表单显示已保存的“早点起 / 运动 / 阅读”与未来周开关关闭；重新打开并保存 → 未来周立即恢复。

### 8) 页签与占位页

- 记录页：显示“下一步就能在这里记录今天。”，`#panel-record` 内零个 input/textarea/select，只有 1 个“先回到周历”按钮；URL 不变。
- 面板页：显示“下一步就能在这里看见你的数据。”，零个表单控件。
- 页签键盘：End/ArrowLeft/Home 切换正确且焦点跟随；占位页按钮可回到周历。

### 9) 360px 响应式

- 周历页、记录页、面板页：`documentElement.scrollWidth === 360`；周历仅在自己的 `.calendar-scroller` 内横向滚动（内部约 770px）。
- 抽屉：`{x:0, y:96, width:360, height:704}`，贴合 800px 视口底边，为底部面板；内部可纵向滚动。
- 设置：`{x:0, y:64, width:360, height:736}`，底部面板；保存按钮高度 ≥44px 且初始可见；页面无横向溢出。
- 768px / 1280px：页面无横向溢出；768 周历完整放入卡片（单格约 9.2px），360 周历在容器内横滚（单格 11px）。

### 10) prefers-reduced-motion

- 模拟 `reduce` 后重载：`.week-cell--current`、`.week-cell--past`、`.life-grid`、当前格 `::before` 的 `animation-name` 均为 `none`，格子 `transition-duration` 为 `0s`；本周格 `outline-style` 仍为 `solid`。
- 抽屉与设置对话框 `animation-name=none`；保存设置后 toast 的 `animation-name=none`。

### 11) 清空与损坏数据

- `localStorage.clear()` 后刷新：回到引导，无周历。
- 写入 `{broken` 后刷新：回到引导并显示“没有读到之前的本机数据。”+“本机保存的数据已损坏（不是有效的 JSON），无法读取。继续开始会重新写入本机记录。”；提交前原值仍为 `{broken`，不会静默覆盖。

### 12) 请求与控制台

- 生产预览单次流程共 20 个本地请求（页面、脚本、样式、favicon）；开发模式包含 Vite 模块与 HMR 共 175 个本地请求。全部以 `http://127.0.0.1:5173/` 或 `http://127.0.0.1:4173/` 开头；外部请求 `[]`。
- 全程 console error `[]`、page error `[]`。

## 4. 观察到的性能（Edge headless，软件渲染）

在同一台机器、生产构建 `http://127.0.0.1:4173/`、1280×900 下测量，仅作工程参考，不等同于真机 GPU 性能：

| 项目 | 观察值 | 说明 |
| --- | --- | --- |
| 提交引导 → JS 创建 4,420 个格子完成 | 约 0.13–0.45s（测试波动） | `queueMicrotask` 时 DOM 已含 4,420 个 `.week-cell` |
| 冷启动首次绘制到首帧 | 约 1.0–1.1s | 新 Edge 进程首次绘制；主要耗时是首帧栅格化而非 JS；多次新进程在 1.0–1.4s 间波动 |
| 同进程暖启动首帧 | 约 0.39–0.44s | 单个浏览器进程内后续 A/B（新 context） |
| 稳定后帧间隔 | 16.6–16.7ms（约 60fps） | 4,420 个格子渲染完成后；没有持续掉帧 |
| 开关「只看已走过」定向测量 | 两帧约 13–46ms；同步点击 <2ms；无 long task | `perf.mjs` 分别测开/关；完整验收流程中偶见约 60–240ms 的帧调度波动（headless 软件渲染的调度差异），不是 JS 重渲染 |
| 打开周抽屉 | 同步点击 <1ms；首帧约 50–62ms | 单个模态框挂载与绘制 |

首屏的性能取舍：4,420 个原生 `<button>` 保留了语义与键盘可达性；格子渐显放到整张网格容器上，本周呼吸环只看 `transform`/`opacity`，避免 4,420 个逐格动画的持续绘制；开关不重渲染也不逐个重样式 3,000 多个未来格，而是改两张绝对定位遮罩的透明度/可见性。冷启动首次栅格化仍是后续可优化点（按行虚拟化或 Canvas 方案已记录在 README 的限制里）。

## 5. 验收中发现并修掉的问题

1. **未来记录日期校验方向写反**：`validateDayLog` 最初把 `daysBetween(date, today) > 0` 当作“日期晚于今天”，单测中“明天被拒绝”失败后改为 `daysBetween(today, date) > 0`。这说明日期差函数的方向必须先用测试钉死。
2. **点遮罩关闭后焦点没有回到触发格**：`mousedown` 默认动作会在 React 卸载抽屉后把焦点丢给 `body`；在抽屉/设置遮罩的 `onMouseDown` 里 `preventDefault()` 后，`useModal` 的焦点归还生效。
3. **未来遮罩最初作为 grid 子项扰乱了自动排布**：它会让网格自动放置算法跳过被占区域，导致行数列数错位。改为绝对定位的 L 形两块矩形（本周行后半段 + 其余整行），不再参与网格布局。
4. **逐格动画与逐格隐藏未来格在 headless 下很重**：初版 4,420 个 per-cell opacity/transform 动画让稳定帧间隔掉到 30–80ms，逐格 `visibility` 切换造成约 400–500ms long task。改成整张网格一次渐显 + 单格 `transform/opacity` 呼吸环 + 两张遮罩后，稳定为 16.7ms/帧，开关定向测量降到 1–2 帧且无 long task。
5. **移动端固定年龄栏露出相邻半列**：横滚时 4px 内边距与行缝让陶土格在年龄文字旁露出细条；通过去掉左侧内边距、滚动时给年龄标签补连续纸色底解决（`data-scrolled` 仅作为 CSS 标记，不触发 React 重渲染）。
6. **滚动高度多出空白**：引导页背景装饰伪元素向底部溢出把页面撑高；改为非布局背景渐变后，1280×900 下引导页正好一屏。

## 6. 尚未验证 / 明确限制

- **没有在真实低端设备/手机 Safari/Firefox 上实测**：本次只有本机 Windows Edge（headless）。首次挂载的 0.4–1.1s（软件渲染）和小屏密集格子的触控体验，需要在你的真机上再感受一下。
- M2–M4 全部未实现（真实记录、统计/分享卡、导入导出/正式清空）；`记录`、`面板` 是占位，`设置`里对应按钮禁用。不要用本轮版本作为唯一数据备份。
- 没有做屏幕阅读器（NVDA/VoiceOver）实际朗读测试；只验证了语义标签、`aria-*`、键盘焦点、可访问名称和对比度计算。

> 原先列出的“没有远端 GitHub Actions 运行记录”已于 2026-12-19 解除，实跑记录见下节。

## 7. GitHub Pages 远端实跑（2026-12-19 补充）

### 7.1 仓库、推送与 Pages 设置

- 远程仓库：`https://github.com/hhhhhhh569/life-viz`（public，默认分支 `main`）。
- 本地 `origin`：`https://github.com/hhhhhhh569/life-viz.git`；`git push -u origin main` 成功，`main` 跟踪 `origin/main`。
- Pages：通过 GitHub API 启用 `build_type: workflow`；`html_url` 为 `https://hhhhhhh569.github.io/life-viz/`，`https_enforced: true`。

### 7.2 Actions 运行

| 运行 | 触发 | 提交 | 结果 |
| --- | --- | --- | --- |
| [Run #1 · 50445765739](https://github.com/hhhhhhh569/life-viz/actions/runs/50445765739) | push `main` | `db1ac16` | completed / success |
| [Run #2 · 50446136496](https://github.com/hhhhhh569/life-viz/actions/runs/50446136496) | workflow_dispatch | `db1ac16` | completed / success |

两次运行的两个 job（Test and build、Deploy to Pages）均为 success；步骤包含 `npm ci`、`npm run test`、`npm run build`、Configure Pages、Upload dist as Pages artifact、Deploy to Pages。下载的 `github-pages` artifact 内为 `index.html`、`favicon.svg`、`assets/index-6XjPe8SK.js`、`assets/index-D9MWM9k_.css`，与本地 `dist/` 文件名和字节数一致。

### 7.3 线上访问与浏览器验收

- 线上 `https://hhhhhhh569.github.io/life-viz/` 及 `favicon.svg`、JS、CSS 均返回 `200`（体积分别为 747 / 919 / 243277 / 49643 字节，与构建产物一致）；HTML 中脚本与样式为相对路径 `./assets/...`，在仓库子路径下正确解析。
- 用本机 Edge headless 直接打开线上地址：首次引导标题“把一生，画成一张周历。”可见；填入示例生日 `2004-03-15` 并点击“开始记录”后进入周历，摘要“你已走过 1,187 周， 正在第 1,188 周。”，`.week-cell` 数量为 `4420`；`localStorage` 只有 `life-viz:v1` 且 `settings.onboarded === true`、`settings.birthDate === "2004-03-15"`。
- 线上页面加载的 4 个请求全部同源（`https://hhhhhhh569.github.io`），外部请求 `[]`；console error `[]`、page error `[]`。
- 传播观察：Pages 部署刚完成时，本机出口的 CDN 节点对 `/life-viz/` 一度仍返回旧的 404（`x-cache: HIT`）；同一时间另一出口抓取已返回 200。约 2 分钟后本机出口与浏览器也均拿到 200。该现象属于 CDN 传播，无需修改构建配置。
- 本轮只改了文档，未改应用代码，因此沿用前述本地测试与构建结果；新增验证只针对远端部署与线上加载。
