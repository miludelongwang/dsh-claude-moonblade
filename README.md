# 月下持剑少女 · DSH 启动动画

给 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 的 DSH Web GUI 加一段开屏：每次打开或刷新界面，先播放 Claude 桌面端同人动画「月下持剑少女」——金色线稿到上色、剑光、火凤与烟花、英文字幕和音效，再淡到半透明循环背景，最后透出真正的 DSH 界面。

**非 Anthropic 官方产品**，与 Anthropic 无关；动画素材来自 [wynneceles/ai-boot-animations](https://github.com/wynneceles/ai-boot-animations) 的 `claude/` 目录，按 CC BY-NC-ND 4.0 原样使用（不可商用、不可修改后再发布）。详见 [NOTICE.md](NOTICE.md) 与 [assets/LICENSE.md](assets/LICENSE.md)。

![预览](docs/preview.svg)

## 功能

- **开屏动画**：原片 `intro.mp4` 从 0 播放；10.767s 处用 1.2s 淡到 25%，透出 DSH 界面；片尾切到 `loop.mp4`，以半透明动态背景常驻。
- **字幕**：4.087–7.189s 与 8.281–11.3s 的英文花体字幕，白色描边 + 柔光。这两句刻意保留原片的英文原文，不做本地化翻译。
- **跳过**：右上角「跳过」，或按 `Esc` / `空格`；淡出后按钮仍可用。
- **声音**：浏览器拦截带声自动播放时先静音播放，右上角显示「开启声音」；播放中可在同一按钮切换静音/取消静音。把「开屏音量」滑块拉离 0 会同时取消静音。
- **设置**：右下角月亮按钮从开屏起就可打开——开屏动画开关、循环背景开关、背景不透明度（0–80%）、开屏音量、重新播放、关闭动画。设置保存在浏览器本地（`localStorage`）。
- **不改 DSH 本体**：只注册一个 `shell.overlay` 图层和一个只读媒体路由；卸载后什么都不留。
- **兜底**：HEVC 硬解不可用、素材 404、解码失败或 `prefers-reduced-motion` 时，改播原创矢量月夜场景或直接放行界面；如果循环背景也解不出来，会淡出回到原界面，不会卡在黑屏。

## 系统要求

- DSH `0.2.2-rc.x`（`engines.dsh` 限定 `>=0.2.2-rc.3 <0.3.0`），Web 或桌面版 GUI。
- 原片为 **HEVC 1080p**。Chromium/Electron 需要系统与 GPU 支持 HEVC 硬解（Electron ≥22 已在 Windows 内置该路径；NVIDIA/AMD/Intel 较新的 GPU 通常可用）。不能硬解时自动走矢量兜底。
- npm 包约 52MB（两段原片本身约 51MB），首次安装和首次播放需要一点时间。

## 安装

### 从插件市场（dshmarket / 发现）

在 DSH 里打开 **插件 → 插件市场**（旧版是 **设置 → 插件市场**；dsh 0.2.1+ 也可用 **插件 → 发现**，索引源加 `https://cdn.jsdelivr.net/npm/dsh-plugin-catalog/index.json`），搜索 `dsh-claude-moonblade` 或「月下持剑少女」，点 **安装**。

> 市场条目审核与索引同步需要时间；如果暂时搜不到，请用下面的 npm 方式安装。

### 从 npm（手动安装）

在 DSH 的「插件」页 **Add plugin** 里填 `dsh-claude-moonblade`，或：

```sh
dsh plugin --profile desktop add dsh-claude-moonblade
```

装好后刷新 DSH 页面（或重启桌面版）即可看到开屏。

### 本地目录开发

在仓库根目录用 DSH 的 `plugin_manager` 选择 `install_bundle`，target 指向本目录；或：

```sh
dsh plugin --profile desktop add link:<本目录绝对路径>
```

## 使用

- 启动/刷新后自动播放；点右上角「跳过」或按 `Esc`/`空格` 立刻进入循环背景（若开启）或关闭。
- 播放约 10.8 秒后，界面开始透出，画面以 25% 不透明度继续到片尾，然后换成循环背景。
- 右下角月亮按钮在开屏、兜底和循环背景阶段都可打开设置；关闭「循环背景」会把残留背景也淡出，但不会打断仍在播放的开屏。
- 想彻底停用：在「插件」页关掉本 bundle，或在设置里点「关闭动画」（仅关闭效果，插件仍安装；右下角会留一个小月亮用于重新打开设置，停用 bundle 后才会消失）。

## 排障

| 现象 | 原因 / 处理 |
| --- | --- |
| 只看到矢量月夜场景 | 本机无法硬解 HEVC，或视频路由不可用（例如页面挂在子路径）。动画仍可用，原片不会播放。 |
| 没有声音 | 浏览器自动播放策略拦截；点右上角「开启声音」；已静音时同一按钮会显示「静音」的切换。系统静音时也不会出声。 |
| 刷新后没有开屏 | 确认「插件」页里本 bundle 与行都是启用状态；再刷新一次。首次安装后若未生效，重启 DSH。 |
| 页面加载慢 | 首次要读 44MB 的 `intro.mp4`；之后走浏览器缓存。 |
| 想恢复原装 | 停用/卸载本插件；不会修改 DSH 任何文件。 |

## 卸载

```sh
dsh plugin --profile desktop remove dsh-claude-moonblade
```

或在「插件」页移除。`localStorage` 里的 `dsh-claude-moonblade:v1` 设置可留在浏览器里，也可手动清除。

## 素材与授权

- 代码、SVG 插画、文档：MIT，见 [LICENSE](LICENSE)。
- `assets/intro.mp4`、`assets/loop.mp4`：来自上游 `claude/assets/`，**逐字节未修改**；分镜/动作/剪辑 by wynneceles，画面由 Seedance 生成；角色形象是网络流传的 Claude 拟人同人，著作权归原设计者。按 [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/deed.zh-hans) 原样分享：可安装、可原样转发（注明出处），不可商用、不可修改后再发布。
- 上游代码为 GPL-3.0，本项目未复制其代码。
- 非官方同人项目；Claude 是 Anthropic 的商标，与 Anthropic 无关联。

## 开发

```sh
node --check index.js
node --check client.js
node scripts/smoke.mjs        # 用临时 HTTP 服务验证 Range/HEAD/416/404
npm pack --dry-run            # 检查发布文件
```

结构：

- `index.js` — Host：`webServer` 前缀路由 `/dsh-claude-moonblade/media/`，只读、支持单段 Range。
- `client.js` — Client：`shell.overlay` 播放器、字幕、控制、设置、矢量兜底。
- `assets/` — 原片、上游授权、市场卡片图标。
- `locale/`、`docs/`、`icon.svg` — 插件管理器展示用元数据。

## English

Moonlit Sword Maiden — a fan-made Claude-desktop boot animation for the DeepSeek Harness Web GUI. Plays a 22-second intro with subtitles and sound, fades into the app at 10.767 s, then leaves a translucent looping background. Skip with the top-right button or `Esc`/`Space`; the crescent button at the bottom-right holds opacity, volume, replay and turn-off controls. The unmodified 1080p HEVC videos are bundled (CC BY-NC-ND 4.0, not for commercial use or modified redistribution); an original vector scene covers devices that cannot decode HEVC. Install from the plugin market (`Plugins → Plugin market`, or `Discover` with the `dsh-plugin-catalog` index) by searching for `dsh-claude-moonblade`; if the listing has not synced yet, use `dsh plugin --profile desktop add dsh-claude-moonblade`. Not affiliated with Anthropic.
