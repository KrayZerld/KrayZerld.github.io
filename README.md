# KrayZerld.github.io

> KrayZerld 的单页个人主页，以深蓝晒图、非对称排版和五条动态轨道构成一座 **午夜观象台（Midnight Cyanotype Observatory）**。
>
> 基于 **React 19、TypeScript 和 Canvas 2D** 构建。移动指针可读取相对太阳的方位与距离，点击页脚可点亮星空或追踪一条轨道。

## 核心特性

### 1. 蓝晒图与轨道绘制

* **双尺度网格**采用 28 px 细网格与 140 px 主网格。宽屏下标题与太阳徽章左右排列，窄屏下徽章移至标题上方。
* **五条开普勒轨道**以太阳徽章为共同焦点。滚动或调整窗口大小时，画布重新定位焦点。选中星座后，虚线连接太阳与对应星体。
* **实时读数**在宽屏页脚显示。左侧显示选中轨道的平近点角 `M`、归一化距离 `r/a` 和离心率 `e`，右侧显示指针相对太阳的方位角 `AZ` 和距离 `R`。这些数值来自页面模拟。

### 2. 星体彩蛋与动画

* **三种互斥高亮**共用一个锁定状态。点击 `POWERED` 点亮圆点星，十字星保持原样。点击 ♓ 或 ♊ 则切换到对应轨道。悬停和键盘聚焦均不会触发锁定。
* **自适应帧率**按主指针精度分别以 60 FPS 或 30 FPS 为目标。页面进入后台时暂停绘制，恢复后跳过暂停时段。
* **减少动态效果**开启时，星空与轨道切换为静态绘制，仍可切换高亮和查看读数。

## 技术栈

| 层级 | 组件 / 工具 | 核心用途 |
| :--- | :--- | :--- |
| **界面** | React 19、TypeScript 5 | 组件、交互状态与类型检查 |
| | Tailwind CSS 4、Fontsource、Lucide React | 响应式布局、本地字体与状态图标 |
| **绘制与动效** | Canvas 2D、Path2D | 星场、轨道投影、路径缓存与指针准星 |
| | Motion | 页面入场、气泡切换与复制反馈 |
| **构建与测试** | Vite 6、pnpm | 本地开发、依赖管理与静态资源打包 |
| | Vitest、jsdom | 帧率调度与组件交互回归测试 |
| **部署** | GitHub Actions、GitHub Pages | 构建并发布静态站点 |

## 目录结构

```text
KrayZerld.github.io/
├── .github/workflows/deploy.yml    # GitHub Pages 构建与部署
├── index.html                      # 页面元数据与无脚本内容
├── package.json                    # 项目版本、脚本与依赖
├── pnpm-lock.yaml                  # 依赖锁文件
├── vite.config.ts                  # Vite 插件与站点根路径
├── public/favicon.png              # 站点图标
├── src/
│   ├── main.tsx                    # React 入口与动效偏好
│   ├── App.tsx                     # 页面布局与高亮状态
│   ├── index.css                   # 配色、网格与气泡样式
│   ├── assets/sun-emblem.webp      # 太阳徽章
│   ├── components/
│   │   ├── AstralBackdrop.tsx      # 网格、纸张纹理与边框
│   │   ├── AstralCanvas.tsx        # 星场、轨道与实时读数
│   │   ├── SunEmblem.tsx           # 邮箱提示与复制反馈
│   │   └── ZodiacFooter.tsx        # 页脚按钮与锁定气泡
│   ├── data/profile.ts             # 个人资料与页脚文案
│   ├── hooks/useHoverIntent.ts     # 邮箱提示的悬停延迟与焦点处理
│   └── lib/
│       ├── canvasViewport.ts       # 画布尺寸、太阳定位与滚动监听
│       ├── starRenderer.ts         # 星场绘制与高亮
│       ├── orbitRenderer.ts        # 轨道绘制与路径缓存
│       ├── frameClock.ts           # 帧率调度
│       └── orbitalMath.ts          # 轨道参数、开普勒方程与投影
└── tests/
    ├── frameClock.test.ts          # 多刷新率与长帧测试
    └── interactions.test.tsx       # 气泡、高亮、键盘与滚动定位测试
```

## 快速使用（网页版）

1. 打开 [KrayZerld.github.io](https://krayzerld.github.io/)。
2. 将鼠标悬停在太阳徽章上查看邮箱，点击徽章复制地址。复制失败时，可选中地址手动复制，或点击链接打开邮件应用。
3. 点击页脚的 `POWERED`、♓ 或 ♊ 探索彩蛋。再次点击同一按钮即可解除锁定。

## 快捷键一览

| 快捷键 / 操作 | 功能说明 |
| :--- | :--- |
| `Tab` / `Shift + Tab` | 向前或向后移动键盘焦点 |
| `Enter` / `Space` | 激活当前聚焦的按钮 |
| `Esc` | 关闭邮箱提示并解除页脚锁定 |
| 点击 `POWERED` | 显示 `WHISPYRM`，放大圆点星并增加淡蓝色光晕 |
| 点击 ♓ | 显示 `KrayZerld`，高亮双鱼座轨道 |
| 点击 ♊ | 显示 `Geminyan`，高亮双子座轨道 |

## 本地开发与构建

### 环境前置

* [Node.js](https://nodejs.org/) 22 或更高版本
* [pnpm](https://pnpm.io/) 12.25.1，与 `package.json` 的 `packageManager` 一致

### 常用命令

在仓库根目录执行。开发服务器与生产预览会持续运行，可按 `Ctrl + C` 停止。

```bash
# 按锁文件安装依赖
pnpm install --frozen-lockfile

# 启动开发服务器
pnpm run dev

# 执行全部测试
pnpm test

# 执行 TypeScript 检查并构建到 dist/
pnpm run build

# 本地预览上一次构建的产物
pnpm run preview
```

### 自定义内容

* 在 [profile.ts](src/data/profile.ts) 修改昵称、标语、邮箱、默认读数和页脚文案。
* 更换站点身份时，同步更新 [index.html](index.html) 中的标题、分享卡片、站点地址和无脚本邮箱链接。
* 在 [orbitalMath.ts](src/lib/orbitalMath.ts) 调整轨道参数，在 [index.css](src/index.css) 调整配色与排版。

### 部署到 GitHub Pages

1. 在仓库的 **Settings → Pages → Build and deployment** 中，将 **Source** 设为 **GitHub Actions**。
2. 推送到 `main` 分支，或在 Actions 中手动运行 [Deploy to GitHub Pages](.github/workflows/deploy.yml)。
3. 工作流使用 Node.js 22 按锁文件安装依赖，执行 `pnpm test`。测试通过后运行 `pnpm run build` 并发布 `dist/`。

## 安全与隐私说明

* **邮箱地址**在页面源码中公开。激活太阳徽章时，页面尝试将地址写入剪贴板，不读取剪贴板内容。
* **指针坐标和轨道读数**均在浏览器内计算。锁定状态仅保存在内存中，刷新后清除。
* **字体、徽章与脚本**随站点一起发布。禁用 JavaScript 后，页面仍提供标题和邮件链接。

## 版本演进

### v1.0.0

* 午夜蓝晒图主页呈现五条开普勒轨道与实时指针读数，滚动和缩放时轨道焦点跟随太阳徽章。
* 点击 `POWERED` 点亮星空，点击星座锁定对应轨道，按 `Esc` 解除高亮。邮箱气泡随可用空间调整位置，复制失败时可用键盘访问邮件链接。
* 星场与轨道共用自适应帧率调度，支持减少动态效果。GitHub Actions 在 Vitest 测试和构建通过后部署至 GitHub Pages。
