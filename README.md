# SuperClip

智能剪贴板管理器。自动分类、OCR 识别、中英文关键词提取、Nord 主题卡片看板。

## 技术栈

| 模块 | 技术 |
|------|------|
| 框架 | Electron 41 + React 19 + TypeScript 6 |
| 构建 | Vite 8 + TailwindCSS 4 |
| 存储 | better-sqlite3 + FTS5 trigram |
| 分词 | @node-rs/jieba (Rust N-API) |
| OCR | Windows.Media.Ocr (Python winrt) |
| 测试 | Vitest 4 |
| 打包 | electron-builder (Windows NSIS x64) |

## 快速开始

```bash
# 安装依赖
npm install

# 创建 Python 虚拟环境 (OCR 需要)
python -m venv venv
venv\Scripts\pip install winrt-windows-media-ocr winrt-windows-graphics-imaging winrt-windows-storage

# 开发模式
npm run dev

# 运行测试
npm test

# 打包
npm run dist
```

## 项目结构

```
src/
├── main/                   # Electron 主进程
│   ├── index.ts            # 入口：窗口、托盘、全局快捷键
│   ├── preload.ts          # Context Bridge (window.api)
│   ├── clipboard-monitor.ts # 剪贴板轮询监控 (500ms)
│   ├── database.ts         # SQLite + FTS5 全文检索
│   ├── classifier.ts       # 内容自动分类 (text/code/link/image/file)
│   ├── segmenter.ts        # jieba 中英文关键词提取
│   ├── ipc-handlers.ts     # IPC 通道注册
│   └── ocr.ts              # OCR 管道 (调用 Python 子进程)
├── renderer/               # React 渲染进程
│   ├── App.tsx             # 根组件
│   ├── globals.css         # Nord 主题 CSS 变量
│   ├── components/
│   │   ├── TitleBar.tsx    # 自定义无边框标题栏
│   │   ├── Sidebar.tsx     # 侧边栏：分类导航 + 置顶筛选 + 主题切换
│   │   ├── SearchBox.tsx   # 搜索框 (Ctrl+K)
│   │   ├── CardGrid.tsx    # 三列卡片网格
│   │   ├── ClipCard.tsx    # 剪贴条目卡片
│   │   ├── CodeBlock.tsx   # 代码预览块
│   │   ├── DetailModal.tsx # 详情弹窗
│   │   ├── ContextMenu.tsx # 右键菜单
│   │   ├── ImagePreview.tsx # 图片异步加载
│   │   ├── ImageZoom.tsx   # 图片全屏查看
│   │   ├── SelectBar.tsx   # 多选操作栏
│   │   ├── Toolbar.tsx     # 标题 + 计数
│   │   └── StatusBar.tsx   # 底部状态栏
│   └── hooks/
│       ├── useClips.ts     # 剪贴数据状态管理
│       ├── useSearch.ts    # 防抖搜索
│       └── useTheme.ts    # 主题切换 (Nord Light / Catppuccin)
├── shared/
│   └── types.ts            # 共享类型定义
scripts/
│   └── ocr.py              # Windows WinRT OCR 脚本
tests/
    ├── database.test.ts    # 数据库层测试 (15 cases)
    ├── classifier.test.ts  # 分类器测试
    └── segmenter.test.ts   # 分词器测试
```

## 功能清单

### 已完成

- [x] **剪贴板监控** — 500ms 轮询，文本 + 图片变化检测，自复制去重（pause + resume 同步机制）
- [x] **自动分类** — text / code (JS, Python, SQL, Shell, Rust, Go, Java, TS, C++) / link / image / file
- [x] **SQLite 持久化** — WAL 模式，FTS5 trigram 全文检索，支持中文子串搜索
- [x] **中英文关键词提取** — jieba 分词 + 双语停用词过滤 + TF 排序，取 top 5
- [x] **图片 OCR** — Windows WinRT OCR 引擎，中英文识别，异步非阻塞，结果实时推送到 UI
- [x] **卡片看板 UI** — 三列网格布局，按分类渲染不同样式（代码块 / URL / 图片缩略图 / 文件路径）
- [x] **分类筛选** — 侧边栏按 text/code/link/image/file 过滤，显示各类计数
- [x] **置顶/收藏** — 单条 pin/unpin，侧边栏 Pinned 筛选
- [x] **全文搜索** — FTS5 trigram 中英文搜索，200ms 防抖
- [x] **详情弹窗** — 双击卡片查看完整内容，图片 + OCR 文本，关键词标签
- [x] **右键菜单** — 复制 / 置顶 / 删除
- [x] **多选操作** — Ctrl+Click 选中多条，批量复制 / 置顶 / 删除
- [x] **图片查看** — 异步 base64 加载，缩略图 + 全屏 Zoom
- [x] **主题系统** — Nord Light / Catppuccin Mocha 双主题，localStorage 持久化
- [x] **系统托盘** — 像素画图标，点击显隐窗口，右键菜单退出
- [x] **全局快捷键** — `Ctrl+Shift+V` 任意位置呼出/隐藏
- [x] **无边框窗口** — 自定义标题栏拖拽 + 最小化/最大化/关闭
- [x] **测试覆盖** — 数据库 15 cases + 分类器 + 分词器，共 27 tests

### 未完成

- [ ] **代码语法高亮** — CodeBlock 目前为纯文本 `<pre>`，缺少 highlight.js / Shiki 高亮
- [ ] **搜索结果高亮** — 搜索命中片段未在卡片中标记高亮
- [ ] **虚拟滚动** — CardGrid 使用普通 overflow 滚动，大量数据时需要虚拟化
- [ ] **复制 Toast 提示** — 点击复制后无视觉反馈，需 Toast 组件
- [ ] **关键词可编辑** — DetailModal 中关键词为只读展示，设计稿要求可编辑
- [ ] **数据生命周期** — 缺少按时间/数量自动清理旧记录的机制（置顶豁免）
- [ ] **来源应用追踪** — `source_app` 字段始终为 null，未实现窗口来源检测
- [ ] **跨平台 OCR** — 当前 OCR 依赖 Windows WinRT，macOS/Linux 不可用
- [ ] **组件测试** — 缺少 React 组件的渲染测试
- [ ] **macOS / Linux 打包** — electron-builder 仅配置了 Windows NSIS x64

## 快捷键

| 快捷键 | 功能 |
|--------|------|
| `Ctrl+Shift+V` | 全局呼出/隐藏窗口 |
| `Ctrl+K` | 聚焦搜索框 |
| `Ctrl+Click` | 多选 |
| `Double Click` | 查看详情 |
| `Right Click` | 右键菜单 |
| `Escape` | 清空搜索 |
