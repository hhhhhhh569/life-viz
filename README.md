# 人生周历 · Life Viz

> 把一生画成一张周历，把每一天记成温和的数据。

人生周历是一个**纯前端、零账号、不联网**的个人手账：把一生画成 52 列 × 预期年数的周历，把每一天记成心情、精力、睡眠、学习时长、习惯与一句话。它不渲染死亡倒计时，不预测寿命，也不做排行榜——只希望你在一个安静的页面上，看见自己已经走过的路，并愿意记下今天。

当前版本 **v0.1.0 · M1 预览**：已完成 M0（项目/类型/日期与存储纯函数/单测）与 M1（首次引导、设置、周历主画布、周详情抽屉、三页签骨架）。真实每日记录属于 M2，尚未开始。

**在线版本**：<https://hhhhhhh569.github.io/life-viz/>　·　**源码仓库**：<https://github.com/hhhhhhh569/life-viz>

![人生周历桌面端首屏](docs/screenshots/02-calendar-desktop.png)

<sub>截图使用示例生日 2004-03-15、浏览器日期 2026-12-19；你实际看到的天数、周数会按今天自动计算。</sub>

## 预览

| 首次引导 | 周详情抽屉（桌面右侧栏） |
| --- | --- |
| ![首次引导](docs/screenshots/01-onboarding-desktop.png) | ![本周抽屉](docs/screenshots/03-week-drawer-desktop.png) |

| 设置 | 手机端 · 定位本周 |
| --- | --- |
| ![设置](docs/screenshots/04-settings-desktop.png) | ![手机端](docs/screenshots/05-calendar-mobile.png) |

## 功能（M1 已完成）

- **首次引导**：欢迎卡片说明本地隐私；出生日期必填且不得晚于今天；预期寿命默认 85（50–120，且必须大于已活满年龄）；3 个习惯名称可改名或留空（至少留 1 个、最多 3 个）。错误显示在对应字段旁，并自动聚焦第一个出错字段。
- **周历主画布**：
  - 顶部摘要“你已走过 N 周 · 正在第 N 周”，配温和副文案、年龄、已出生天数、本周范围与一张“本周”纸卡。
  - 每格一周、每行一岁；按 `lifeExpectancyYears × 52` 渲染（默认 4,420 格、85 行）；每行有年龄刻度，0/10/20… 岁加重显示。
  - 已走过（陶土暖色实心）、本周（琥珀底 + 深墨描边 + 中心圆点 + 轻微呼吸环）、未来（低对比空心）。状态同时靠形状、文字、描边区分。
  - 「只看已走过」开关：隐藏未来区域并把状态写入 `settings.showFuture`；再次打开恢复未来周。切换只改两片纸色遮罩，不重排 4,420 个格子。
  - 「定位本周」：一键把页面和窄屏横向滚动的周历滚到本周格子并聚焦。
  - 空状态：还没有任何记录时，周历仍完整显示，并用一条轻提示引导去记录页。
- **周详情抽屉**：
  - 点击或用键盘激活任意周：桌面从右侧滑入，≤720px 变为底部面板。
  - 已到来的周（过去或本周）：列出所点周周一到周日的 7 天占位，标出今天、尚未到来的日子与出生前的日子；本轮是只读占位，不提供半成品表单。
  - 未来周：只显示“这一周还没到来”、日期范围与一句留白文案，不出现“还剩/剩余/倒计时”。
- **记录 / 面板页签**：可切换的体面占位页，文案分别是“下一步就能在这里记录今天。”与“下一步就能在这里看见你的数据。”；没有假输入框，也不发请求。
- **设置**：出生日期、预期寿命、1–3 个习惯名称、默认是否显示未来周；隐私说明、版本号；数据导出/导入/清空按钮禁用并标注“即将开放”。保存设置时校验失败不会关闭对话框，也不会改动现有存储。
- **持久化**：只写 `localStorage` 的 `life-viz:v1`；刷新保留；清空站点数据后回到引导。存储失败（如配额不足）会显示中文提示且不改界面状态。

### 还没有做（按里程碑留白）

- **M2**：真实每日记录（保存、回填、修改、取消字段、只填一项也能存、过去可补记、未来禁写）与抽屉、周历、面板同步。
- **M3**：面板（热力图、趋势、温和复盘）、统计口径与 fixture 单测、原生 Canvas 分享卡。
- **M4**：JSON 导出/下载备份、严格导入（前置备份 + 原子替换）、带二次确认的“清空所有数据”。

本轮没有擅自增加：后端、账号、云同步、AI、社交/排行榜、暗黑模式切换、PWA、国际化或更多数据类型。

## 本地运行

环境：Node.js **22.12+**（推荐 24，与 CI 一致）与 npm。

```bash
npm install
npm run dev
```

打开终端打印的地址（默认 `http://localhost:5173/`）。

| 命令 | 作用 |
| --- | --- |
| `npm run dev` | 启动 Vite 开发服务器 |
| `npm run test` | 运行 Vitest 纯函数单测（一次） |
| `npm run test:watch` | 监听模式跑单测 |
| `npm run typecheck` | `tsc --noEmit` 检查类型 |
| `npm run build` | 先类型检查，再构建到 `dist/` |
| `npm run preview` | 本地预览生产构建 |

> 依赖纪律：运行时只有 `react`、`react-dom`；开发依赖只有 `vite`、`typescript`、`vitest`、`@types/react`、`@types/react-dom`。没有 UI 库、图表库、路由库、状态库、日期库、`@vitejs/plugin-react` 或任何测试浏览器包。TSX 由 Vite 内置 esbuild 的自动 JSX 运行时转换；代价是开发时没有 React Fast Refresh（改代码会整页刷新），换来更干净的依赖表。

## 测试与验收

```bash
npm run test
npm run typecheck
npm run build
```

当前基线：**6 个测试文件、125 条 Vitest 用例全绿**；`tsc --noEmit` 无报错；`vite build` 成功（产物约 243 kB JS / 76 kB gzip、49 kB CSS / 10 kB gzip）。

单测覆盖（`src/lib/*.test.ts`）：

- 日期：`parseLocalDate` / `formatLocalDate` 只走本地年月日；跨月、跨年、闰年 2 月 29 日、1900/2000 世纪闰年、周一/周日边界、出生当天、非法日期字符串、注入“今天”。
- 周历：第 0 周 = 出生所在周的周一；当前周索引、本周范围、年龄、已出生天数；`lifeExpectancyYears × 52` 格数；恰好到最后一格（仍是本周）与越过最后一格（全部已走过、不补格）；参考样例 2004-03-15 → 2026-12-19。
- 校验：表单字段级中文错误、边界值、习惯 id 稳定、严格 `Settings` / `DayLog` / `AppDataV1` 校验（含未来日期、日期与索引不一致、睡眠 0.5 步长、学习时长整数、备注 140 字、ISO 时间戳）。
- 存储：缺 key → empty；保存/读取一致；只写单 key；非法数据拒写且不改旧值；配额/权限异常返回中文错误；损坏 JSON 与不合法结构返回 `invalid` 且不自动覆盖。

**真实浏览器验收**：使用本机 Edge（headless，Playwright 仅临时装在 `.tmp/`，不属于项目依赖），在开发与生产构建上跑了 36 组断言，覆盖首次引导校验、刷新保留、清空回引导、损坏数据警告、周数与 7 天抽屉、键盘导航、Esc/遮罩关闭与焦点归还、只看已走过、设置校验/取消/保存、页签、360px 底部面板、减少动效、无 console error 与无外部请求。逐项结果与手动复现步骤见 [docs/VERIFICATION.md](docs/VERIFICATION.md)。

### 手动走一遍（约 2 分钟）

1. `npm run dev`，打开站点 → 在 DevTools → Application → Storage 清空该站点数据并刷新 → 看到欢迎引导。
2. 直接点「开始记录」→ 看到“请选择出生日期。”；填明天 → “出生日期不能晚于今天。”；填 `2004-03-15`、预期寿命 `49` → 范围错误；把三个习惯清空 → “至少保留一个习惯…”。（今天是 2026-12-19 时，2004-03-15 出生者应显示：已走过 **1,187** 周、正在第 **1,188** 周、**22** 岁、已出生 **8,314** 天；其他日期请以单测公式手算。）
3. 恢复合法值并点「开始记录」→ 进入周历；展开「只看已走过」→ 未来区域收起；刷新 → 开关状态仍在。
4. 点「定位本周」或用方向键移动后按 Enter → 抽屉显示周一到周日 7 天；点下周（或未来任意一格）→ 只显示“这一周还没到来”与日期范围；按 Esc 关闭，焦点回到原格。
5. 依次点「记录」「面板」→ 只看到占位文案，URL 不变；打开右上角「设置」→ 改名字/预期寿命触发校验，保存后刷新仍生效；导出/导入/清空为禁用“即将开放”。
6. DevTools → Network 勾选 Preserve log 刷新：应只有本地页面、脚本、样式与 favicon 请求，没有外部域名；Console 无 error。

## 构建与部署到 GitHub Pages

```bash
npm run build   # 产出 dist/
npm run preview # 可选：本地检查 dist
```

`vite.config.ts` 使用 `base: './'`（相对路径），所以同一份 `dist/` 无论部署在 `https://<用户名>.github.io/<仓库名>/` 还是用户主页根路径都能工作，无需把仓库名写进配置。本项目是单页应用，只用页内状态切页，不需要 History 路由回退或 404 hack。

仓库已带工作流 [.github/workflows/deploy.yml](.github/workflows/deploy.yml)：**push 到 `main` 或手动触发 → `npm ci` → `npm run test` → `npm run build` → 上传 `dist/` → 部署 Pages**。

首次部署步骤：

1. 在 GitHub 新建空仓库，把本项目推到 `main` 分支。
2. 打开仓库 **Settings → Pages → Build and deployment → Source**，选择 **GitHub Actions**（不要选 “Deploy from a branch”）。
3. push 到 `main` 后到 **Actions** 页查看 “Deploy to GitHub Pages”；也可以在 Actions 里点 **Run workflow** 手动触发。
4. 工作流完成后，Pages 地址会显示在部署任务的环境链接中（`https://<用户名>.github.io/<仓库名>/`）。之后每次 push `main` 自动更新。

> 若仓库设置里 Pages 的 Source 仍是 “Deploy from a branch”，工作流不会自动接管部署；先切到 GitHub Actions。首次启用 Pages 若提示授权，按页面提示确认即可。

### 当前部署状态（2026-12-19 已验证）

- 远程仓库：[hhhhhhh569/life-viz](https://github.com/hhhhhhh569/life-viz)（public），本地 `origin` 指向 `https://github.com/hhhhhhh569/life-viz.git`，`main` 已推送并跟踪 `origin/main`。
- Pages 的 Build and deployment → Source 已设为 **GitHub Actions**；推送触发的 Run #1（[50445765739](https://github.com/hhhhhhh569/life-viz/actions/runs/50445765739)）与手动触发的 Run #2（[50446136496](https://github.com/hhhhhhh569/life-viz/actions/runs/50446136496)）两个 job 的 test、build、deploy 全部成功，部署提交 `db1ac16`。
- 实跑直接验证了 `base: './'` 在仓库子路径下的表现：线上页面、JS、CSS、favicon 均返回 200；用 Edge 打开线上地址从首次引导走到周历，显示 4,420 个周格、摘要“你已走过 1,187 周，正在第 1,188 周”，`localStorage` 仅写入 `life-viz:v1`；线上页面加载的 4 个请求全部同源，console error / page error 均为 0。
- 说明：部署完成后的几分钟内，本机网络出口的 CDN 节点仍缓存过旧的 404；稍后同一地址已返回 200。若你刚推送就看到旧内容，先强制刷新并等 1–2 分钟，通常是 Pages/CDN 传播延迟而非构建或 `base` 路径问题。

## 数据模型 v1

```ts
type ISODate = string; // 本地日历日 "YYYY-MM-DD"

interface HabitDef { id: string; name: string }

interface DayLog {
  date: ISODate;
  mood?: 1 | 2 | 3 | 4 | 5;
  energy?: 1 | 2 | 3 | 4 | 5;
  sleepHours?: number;              // 0–24，步长 0.5，可空
  studyMinutes?: number;            // 0–1440 的整数，可空
  habits?: Record<string, boolean>; // habitId -> 当天是否完成
  note?: string;                    // ≤ 140 字
  updatedAt: string;                // ISO 时间戳
}

interface Settings {
  birthDate: ISODate;
  lifeExpectancyYears: number; // 默认 85；50–120，且必须大于已活满年龄
  habits: HabitDef[];          // 1–3 个，默认 早起/运动/阅读，带稳定 id
  showFuture: boolean;         // 默认 true；false 表示“只看已走过”
  onboarded: boolean;
}

interface AppDataV1 {
  schemaVersion: 1;
  settings: Settings;
  logs: Record<ISODate, DayLog>;
}
```

当前 `logs` 在 M1 始终为 `{}`；类型、严格校验和存储层的日志处理已为 M2 准备好。导出外层 `{ app: "life-viz", schemaVersion: 1, exportedAt, data }` 的 TypeScript 类型也已放在 `src/lib/types.ts`，M4 才实现导入导出。

### 日期口径（先看这几条就够用）

- 全应用都按**本地时区日历日**算；禁止 `new Date("YYYY-MM-DD")` 与 `toISOString().slice(0, 10)`。解析/格式化只用本地年月日。
- 一周从**周一**开始、周日结束。第 0 周 = 出生日期所在周的周一。
- 当前周索引从 0 开始：`(本周周一 − 第 0 周周一) ÷ 7`。`index < 当前索引` 是已走过，等于今天是本周，大于是未来。
- 摘要里的“已走过 N 周”是已经完整走完的周数 = 当前周索引；“正在第 M 周”= 当前周索引 + 1。
- 年龄 = 已活满的周岁，生日当天加一岁；2 月 29 日出生者在非闰年从 3 月 1 日起满周岁。已出生天数 = 今天 − 出生日期（出生当天为 0）。
- 格数严格为 `lifeExpectancyYears × 52`，每行 52 格，行号即年龄。因为 52 周年比真实日历年略短，在接近设定上限时会出现 `currentWeekIndex ≥ 总格数`：此时不补格、不标错的本周，所有格都算已走过，摘要仍显示真实周序号。
- 其余最小假设（设置何时生效、习惯增删/改名、损坏数据的处理、对比度、性能取舍等）全部记录在 [docs/DECISIONS.md](docs/DECISIONS.md)；规格原文固化在 [docs/MVP_SPEC.md](docs/MVP_SPEC.md)。

## 隐私声明

- 所有数据只保存在你当前浏览器的 `localStorage` 单 key `life-viz:v1` 中，不会上传到任何服务器。
- 没有账号、后端、数据库、云同步、统计、埋点、广告、AI 调用或外部字体/CDN；运行时零网络请求。
- 数据属于你，但浏览器不是长期备份：清理站点数据、换设备或换浏览器都会看不到原记录。导出/导入/备份会在 M4 提供；当前版本请勿把它当作唯一备份。
- 若本机 `life-viz:v1` 被手动改坏，应用不会静默覆盖：会回到引导并显示中文警告，只有你再次提交才开始覆盖。

## 代码地图

```text
src/
  constants.ts              # 应用名、版本、存储 key、默认寿命/习惯等唯一来源
  App.tsx                   # 应用状态：加载、显式落盘、页签、抽屉、设置、toast
  main.tsx                  # 入口，写入 document.title（引用 APP_NAME）
  lib/                      # 纯逻辑 + Vitest 单测
    types.ts                # 数据模型 v1 与导出外层类型
    date.ts / life.ts       # 本地日期、周索引、年龄、生命周期统计
    format.ts               # 数字千分位、中文日期/星期/范围
    validation.ts           # 表单校验 + 严格 Settings/DayLog/AppData 校验
    settings.ts             # 稳定习惯 id、数据构造、替换设置
    storage.ts              # localStorage 单 key 读写与中文错误
  hooks/
    useToday.ts             # 可跨午夜更新的“今天”
    useModal.ts             # 模态框焦点循环、Esc、滚动锁、焦点归还
    useFutureVeil.ts        # 量出未来区域遮罩，供“只看已走过”使用
  components/               # 组件均约 ≤ 250 行
    AppHeader.tsx, Onboarding.tsx, WelcomeMosaic.tsx, HabitFields.tsx
    CalendarPage.tsx, LifeGrid.tsx, ThisWeekCard.tsx, WeekDrawer.tsx
    SettingsDialog.tsx, SettingsAboutData.tsx, SwitchControl.tsx
    PlaceholderPage.tsx, Toast.tsx, icons.tsx
  styles/
    tokens.css              # 颜色、字体栈、圆角、阴影、动效曲线（CSS 变量）
    base.css, shell.css, onboarding.css, calendar.css, drawer.css,
    settings.css, placeholders.css, index.css
docs/
  MVP_SPEC.md, DECISIONS.md, VERIFICATION.md, screenshots/
```

### 几个值得看一眼的实现

- **日期边界用纯函数锁死**：`addDays` 用本地 `new Date(y, m, d + n)` 进位；`daysBetween` 把本地年月日映射到 `Date.UTC` 后相减，避免夏令时把一天变成 23/25 小时；`parseLocalDate` 回读年月日拒绝 `2023-02-29` 这类会被 `Date` 自动进位的假日期。
- **4,420 个格子不卡**：`LifeGrid` 用 `memo`，`cells` 用 `useMemo`；点击和方向键只在容器上委托，不给每格挂监听；整张网格只有一个 Tab 停靠点，方向键移动聚焦，Enter/Space 打开抽屉。
- **只看已走过不重绘网格**：不是逐个改 3,000 多个未来格的样式，而是测出未来区域的 L 形矩形，用两张绝对定位的纸色遮罩盖住；焦点和指针都到不了被盖住的未来周。这样切换只涉及极少元素。
- **动效走合成层**：格子渐显放在整张网格容器上；本周呼吸环只动 `transform`/`opacity`；抽屉滑入、toast 淡入都是轻微 CSS 动画。`prefers-reduced-motion: reduce` 下统一 `animation: none; transition: none`，本周仍有静态描边和圆点。
- **先落盘、后改界面**：`persist()` 先校验并 `setItem`，成功才 `setData`；存储失败时不会出现“看起来保存了，刷新就没了”。

## 已知限制

> 以下均为 2026-12-19 经维护者确认的**已接受限制**，不是待修 bug，也不构成扩大 M2 范围的理由；对应约束冻结在 [docs/DECISIONS.md](docs/DECISIONS.md) 的 D11。

- M1 没有真实记录输入：`记录`、`面板` 是占位页，周抽屉 7 天只读；因此也无法在本轮体验保存/回填/统计/导出分享。
- 没有导出/导入/清空按钮的可用实现；目前清除数据请用浏览器站点数据设置。设置页里的“清空所有数据”同样是禁用占位，M4 才会提供二次确认的正式实现。
- 本机存储损坏时只提供警告并允许重新开始，不做旧数据抢救或自动备份（M4 的导入备份另当别论）。M2 有真实记录后，仍必须保证写入/校验失败不静默覆盖旧数据；导出/备份/抢救仍归 M4。
- 开发模式没有 React Fast Refresh（为遵守依赖白名单没有引入 `@vitejs/plugin-react`），修改源码会整页刷新；不影响生产构建和正常运行，已接受并忽略。
- 4,420 个原生按钮键盘可操作，但未做真实屏幕阅读器（NVDA/VoiceOver）实读测试；密集格子在小屏上单格小于 44px，未做双指缩放或自定义长按放大（触控用横向滚动 +「定位本周」+ 点击打开抽屉来补偿）。这些是已知限制；M2 要保证的是抽屉内真实表单按钮好点（≥44px 高）、键盘可用、错误可读，而不是重做网格手势/无障碍架构。
- 性能在本机 Edge headless（软件渲染）实测：稳定后 60fps（16.7ms/帧）；生产构建开关「只看已走过」在定向脚本中 1–2 帧完成（约 13–46ms，无 long task；完整验收流程中偶有一次约 60–240ms 的帧调度波动）；冷启动首次绘制到首帧约 1.0–1.1s（主要是 4,420 个格子首次栅格化），同一浏览器进程暖启动约 0.39s。**这两项启动耗时对个人 MVP 已接受**；M2 不顺手重构成 Canvas 或按行虚拟化（Canvas 只按规格用于 M3 分享卡）。
- 界面按 360 / 768 / 1280 三档用 Edge 验收；未逐一手测 Safari、Firefox 或旧版浏览器。日期输入框的占位格式由浏览器语言决定，中英文系统显示会略有不同。

## 后续路线

1. **M2 每日记录**：记录页表单与本地保存、回填、修改、取消字段、只填一项也能存、过去补记、未来禁写、清空字段删当日 log；周抽屉显示真实 7 天记录并同步周历/面板。
2. **M3 数据面板与分享**：在 `src/lib/` 实现并单测统计口径（缺失不按 0，兼容空/单日/不足一周），做热力图、趋势、温和复盘；用原生 Canvas 画分享卡并导出 PNG，不含出生日期与笔记。
3. **M4 备份与迁移**：JSON 导出/下载备份、严格导入（外层校验、中文错误、失败不改数据、导入前写 `life-viz:backup` 再原子替换）、带二次确认的清空所有数据。
4. **M5 部署验证（已完成，2026-12-19）**：远程仓库、首次推送、GitHub Actions 两次成功运行与线上访问均已实跑验证；结论记录在 [docs/VERIFICATION.md](docs/VERIFICATION.md) 第 7 节。后续仍须在每次里程碑推送后确认 Actions 与线上版本。

---

慢慢来，日子是一周一周末展开的。
