# 重返未来：1999 · 构筑库（re1999-builds）

一个**纯静态、零依赖、高度可自定义**的角色构筑站：角色属性面板、推荐配队、推荐心相、养成建议。格式参考 cznbuilds.com。

## 快速开始

本地版直接双击 `index.html` 就能打开（数据走 `data.js`，不依赖服务器、没有跨域问题）；也可以运行 `node server.mjs`，再访问 `http://localhost:8899`。

公网只读版：https://rendering-d.github.io/re1999-builds/ 。这个版本没有「编辑数据」，只能浏览。

## 本地版与公网版

- **本地版**（根目录 `index.html`）：保留「编辑数据」编辑器，适合自己改数据。
- **公网版**（`docs/`）：由 `node build-public.mjs` 生成，会自动去掉编辑按钮、编辑弹窗和相关函数，并在构建时校验。
- 仓库：https://github.com/Rendering-D/re1999-builds 。公开仓库里包含本地源版用于维护；GitHub Pages 只发布 `docs/`，所以线上没有编辑入口。

## 文件结构

| 文件 | 作用 | 你要不要改 |
| --- | --- | --- |
| `index.html` | 页面骨架 | 一般不用 |
| `styles.css` | 样式（`:root` 里改主题色） | 想换配色就改 |
| `data.js` | **所有数据**：角色 / 配队 / 心相 / 星级 / 角色定位 | **主要改这里** |
| `app.js` | 渲染 + 筛选 + 编辑 / 导入导出（公网版去掉编辑部分） | 一般不用 |
| `build-public.mjs` | 生成并校验只读版 `docs/` | 一般不用 |
| `docs/` | 公网只读版（GitHub Pages 发布目录） | 不要手改；用脚本生成 |
| `server.mjs` | 本地静态预览，端口 8899 | 一般不用 |
| `images/` | 角色立绘、心相图片（诺谛卡默认立绘 `images/nuodika_insight1.webp`；`images/nuodika_chibi.png` 是详情页「立绘 / 小人」切换的小人图） | 加角色时往里放图 |

## 加角色（两种方式任选）

### 方式一：页面里改（推荐给不熟代码的）

1. 打开页面，点右上角「编辑数据」；
2. 在文本框里改 JSON；
3. 点「应用预览」看效果；
4. 满意后点「导出 data.js」下载，用它覆盖项目里的 `data.js`；
5. 运行 `node build-public.mjs`，把改动同步到公网只读版 `docs/`。

### 方式二：直接改 `data.js`

照 `data.js` 里诺谛卡那条的格式复制一份，填好字段，加进 `characters` 数组。所有字段可留空，页面会显示「待补」。改完同样运行 `node build-public.mjs`。

## 数据结构速览

```js
{
  id: "lucy",          // 唯一英文 id
  name: "露西",
  rarity: "6★",
  afflatus: "智",       // 岩/兽/木/星/灵/智
  role: "输出",         // 角色定位：输出/辅助/生存
  damageType: "现实创伤",
  version: "2.8",       // 版本（只在详情页显示，卡片不显示）
  portrait: "images/lucy.webp",  // 洞悉一立绘（详情页默认主图）
  avatar: "images/lucy.webp",    // 卡片头像，留空用占位
  chibi: "images/lucy_chibi.png", // 可选：详情页「立绘 / 小人」切换（需同时有 portrait）
  stats: { hp, atk, realDef, mindDef, critTech },  // 洞悉三满级五维；无等级表时用，null 显示待补
  statsByInsight: [              // 可选：洞悉/等级预览用的等级表
    { insight: 0, label: "洞悉0", maxLevel: 30,
      stats: { hp: [/* 下标 0 = 1级 */], atk: [], realDef: [], mindDef: [], critTech: [] } },
    // 洞悉1 / 2 / 3 照此格式
  ],
  psychubes: [ { name, priority: "S", icon: "images/psy.png", reason } ],  // 推荐心相
  teams: [ { name, members: [], scenario, note } ],         // 推荐配队
  guide: { insight, resonance, portray }                    // 洞悉/共鸣/塑造
}
```

详情页头部默认显示 `portrait`，卡片用 `avatar`；同时提供 `chibi` 时会多一个「立绘 / 小人」切换。有 `statsByInsight` 时，属性面板显示「洞悉0–3 + 等级」滑条并实时更新五维；没有时回退 `stats` 的静态五维。`statsByInsight` 每个数组的下标是「等级 - 1」。

## 全局设定（meta）

`data.js` 顶部的 `meta` 里可以改：六大灵感克制关系、星级、角色定位、创伤类型、心相优先级。改完筛选器和详情里的克制提示会跟着变。

## 自定义主题色

改 `styles.css` 顶部 `:root` 里的 CSS 变量（背景、卡片、主色 `--accent` 等）即可全局换肤。

## 发布（GitHub Pages）

GitHub Pages 的 Source 设为 **main 分支的 `/docs`**，不要选仓库根目录；根目录是带编辑器的本地源版。`docs/` 自带 `.nojekyll`，不需要 GitHub Actions。

更新步骤：

1. 改 `data.js`、`styles.css` 或 `images/`。
2. 运行 `node build-public.mjs`，生成并校验 `docs/`。
3. 本地确认：源版还有「编辑数据」，`docs/` 已经没有编辑入口。
4. 把源文件和 `docs/` 一起提交，推到 `main`。
5. 等 GitHub Pages 重新构建。

只想发只读版也可以把 `docs/` 单独放到任意静态托管上。Node 只在构建时用到，页面本身仍是纯静态零依赖。

> 页面用 `data.js` 而非 `data.json`，是为了 `file://` 双击也能直接读数据（绕开浏览器对本地 JSON 的跨域限制）。部署到网上后无需改动。
