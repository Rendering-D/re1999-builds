import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Script } from "node:vm";

/*
 * 生成公网只读版：
 *   源目录保留编辑器；docs/ 去掉编辑按钮、编辑弹窗、编辑函数与编辑事件绑定。
 *   只要编辑标记被改动或产物里还留有编辑入口，本脚本就报错，不产出可发布的 docs/。
 */
const rootDir = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(rootDir, "docs");
const expectedOutDir = path.join(rootDir, "docs");

if (outDir !== expectedOutDir) {
  throw new Error("拒绝清理非 docs 目录：" + outDir);
}

const htmlStart = "<!-- build:editor-only:start -->";
const htmlEnd = "<!-- build:editor-only:end -->";
const jsStart = "// build:editor-only:start";
const jsEnd = "// build:editor-only:end";

const htmlBlockPattern = /^[ \t]*<!-- build:editor-only:start -->\r?\n[\s\S]*?^[ \t]*<!-- build:editor-only:end -->[ \t]*\r?\n?/gm;
const jsBlockPattern = /^[ \t]*\/\/ build:editor-only:start[ \t]*\r?\n[\s\S]*?^[ \t]*\/\/ build:editor-only:end[ \t]*\r?\n?/gm;

function countOccurrences(text, needle) {
  return text.split(needle).length - 1;
}

function stripEditorBlocks(source, label, pattern, startMarker, endMarker, expectedBlocks, requiredUi) {
  const startCount = countOccurrences(source, startMarker);
  const endCount = countOccurrences(source, endMarker);
  if (startCount !== endCount) {
    throw new Error(label + " 的编辑标记不成对：start=" + startCount + "，end=" + endCount);
  }
  if (startCount !== expectedBlocks) {
    throw new Error(label + " 的编辑标记数量变了：预期 " + expectedBlocks + " 块，实际 " + startCount + " 块");
  }

  const stripped = source.replace(pattern, "");
  if (stripped.includes("build:editor-only")) {
    throw new Error(label + " 清洗后仍残留 build:editor-only 标记");
  }
  for (const forbidden of forbiddenPatterns[label]) {
    if (stripped.includes(forbidden)) {
      throw new Error(label + " 清洗后仍残留编辑入口：" + forbidden);
    }
  }
  for (const required of requiredUi) {
    if (!stripped.includes(required)) {
      throw new Error(label + " 缺少必要内容：" + required);
    }
  }
  return stripped;
}

const forbiddenPatterns = {
  "index.html": ["btn-edit", "editor-mask", "editor-json", "编辑数据"],
  "app.js": ["btn-edit", "editor-mask", "editor-file", "openEditor", "closeEditor", "applyEditor", "exportData", "importData", "编辑模式"],
};

const sourceHtml = readFileSync(path.join(rootDir, "index.html"), "utf8");
const sourceApp = readFileSync(path.join(rootDir, "app.js"), "utf8");
const sourceData = readFileSync(path.join(rootDir, "data.js"), "utf8");

const publicHtml = stripEditorBlocks(
  sourceHtml,
  "index.html",
  htmlBlockPattern,
  htmlStart,
  htmlEnd,
  2,
  ['id="btn-back"', '<script src="data.js"></script>', '<script src="app.js"></script>', 'href="styles.css"', "还没有角色数据。"],
);

const publicApp = stripEditorBlocks(
  sourceApp,
  "app.js",
  jsBlockPattern,
  jsStart,
  jsEnd,
  3,
  ["function bind()", '$("btn-back").addEventListener("click", showList)', '$("view-detail").addEventListener("click", handleDetailClick)'],
);

try {
  new Script(publicApp, { filename: "docs/app.js" });
} catch (err) {
  throw new Error("docs/app.js 语法检查失败：" + err.message);
}

if (publicHtml.trim() === "" || publicApp.trim() === "") {
  throw new Error("构建结果为空");
}
if (sourceData.trim() === "") {
  throw new Error("data.js 为空");
}

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

writeFileSync(path.join(outDir, "index.html"), publicHtml, "utf8");
writeFileSync(path.join(outDir, "app.js"), publicApp, "utf8");
cpSync(path.join(rootDir, "data.js"), path.join(outDir, "data.js"));
cpSync(path.join(rootDir, "styles.css"), path.join(outDir, "styles.css"));
cpSync(path.join(rootDir, "images"), path.join(outDir, "images"), { recursive: true });
writeFileSync(path.join(outDir, ".nojekyll"), "", "utf8");

const outFiles = ["index.html", "app.js", "data.js", "styles.css", "images", ".nojekyll"];
for (const file of outFiles) {
  if (!existsSync(path.join(outDir, file))) {
    throw new Error("构建产物缺少：" + file);
  }
}

console.log("已生成只读发布目录 docs/");
console.log("  index.html: 移除 " + countOccurrences(sourceHtml, htmlStart) + " 块编辑区域");
console.log("  app.js: 移除 " + countOccurrences(sourceApp, jsStart) + " 块编辑代码");
console.log("  已校验：无编辑按钮、无编辑弹窗、无编辑函数、app.js 语法通过");
