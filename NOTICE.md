# 署名 / Attribution and licensing notice

## 动画素材（不在 MIT 范围内）

- 来源仓库：[wynneceles/ai-boot-animations](https://github.com/wynneceles/ai-boot-animations)，目录 [`claude/`](https://github.com/wynneceles/ai-boot-animations/tree/main/claude)
- 文件：`assets/intro.mp4`、`assets/loop.mp4`（另复制上游 `assets/LICENSE.md` 为 `assets/LICENSE.md`）
- 分镜、动作与剪辑：wynneceles；画面由 Seedance 生成
- 角色形象：网络广泛流传的「克劳德」拟人同人形象，非上游作者原创，著作权归原设计者
- 授权：**CC BY-NC-ND 4.0**（可原样非商业分享并注明出处；**不可商用，不可修改后再发布**）
  - <https://creativecommons.org/licenses/by-nc-nd/4.0/deed.zh-hans>
- 本包对两个 mp4 **未做任何修改**（未转码、未裁剪、未重新封装、未替换音轨），仅原样随包分发。播放时的缩放、淡入淡出、字幕与叠加画面由插件代码完成，不改变文件本身。
- 开屏音效来自 Freesound 的 CC0 素材，上游清单见 [claude/CREDITS.md](https://github.com/wynneceles/ai-boot-animations/blob/main/claude/CREDITS.md)。
- 原片中的字幕由本插件以 HTML 文本再现；原片本身不含可分离字幕轨。

### 完整性校验

| 文件 | 字节 | Git blob SHA-1 | SHA-256 |
| --- | ---: | --- | --- |
| `assets/intro.mp4` | 44,075,850 | `e7f16742b51718ac7399d4a29bfea9da1d52c38d` | `2c5a090fb589ed517cc95f749e582f9f6e5eda7b5af8ddc736b48625e74a05fe` |
| `assets/loop.mp4` | 8,647,581 | `e96e5e73d1479169c941cc5699a7fe66e0f6e304` | `492ae88ce5dfd3ab0e5913f3d308941397d1b1741d0a4f07293129e865d768b7` |
| `assets/LICENSE.md` | 1,208 | `29b5a28ae0d2ff0d9ce3ddb2a52ec742a94421d5` | `e59d0e1849e7a70f91f43af049dae4c5fc716c04d91348102c122e0f74a2e686` |

两个 mp4 的 Git blob SHA-1 与上游 `claude/assets/` 的 tree 条目一致；`assets/LICENSE.md` 与上游原文一致。`assets/LICENSE.md` 为上游原文，未改动。

## 本插件代码与插画

- `index.js`、`client.js`、`icon.svg`、`assets/icon-180.png`、`docs/preview.svg` 与文档：MIT，见 [LICENSE](LICENSE)。
- 矢量兜底场景、月亮图标与详情页插画为本项目原创，不包含原片截帧，也不以原片为描摹对象。

## 非官方声明

本项目是非官方同人作品，与 Anthropic 无关。Claude 是 Anthropic 的商标；DeepSeek Harness 是 DeepSeek 的产品。动画素材的权利归其各自权利人所有，本包仅按上游 CC BY-NC-ND 4.0 条款做非商业的原样分享。

## 使用限制

- 不得将本包或其动画素材用于商业目的（售卖、付费分发、商业宣传等）。
- 不得修改动画素材后再发布；如需自己的动画，请使用上游仓库的 `build.sh` 替换素材，而不是修改并转发本包中的文件。
- 本包不提供任何担保；安装第三方插件即在其权限下运行第三方代码，请自行评估。
