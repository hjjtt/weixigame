// 生成《微信小程序综合实训——AI 赋能可上线小程序开发》实训任务书 docx
// 内容忠实转录自用户提供的三张图片
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  Header, Footer, PageNumber, AlignmentType, HeadingLevel,
  WidthType, BorderStyle, ShadingType, PageBreak, TableLayoutType,
  VerticalAlign, LevelFormat,
} = require("docx");
const fs = require("fs");

// ── 调色板（Plain Paper 中性灰，适合"任务书/评分标准"类正式文档）──
const P = {
  primary: "000000",   // 纯黑标题
  body: "000000",      // 纯黑正文（Profile A 正式文档）
  secondary: "595959", // 次要灰
  accent: "1F4E79",    // 表头深蓝
  surface: "EAF1F8",   // 表头浅蓝底
  altRow: "F7F9FC",    // 斑马纹浅灰
  line: "BFBFBF",      // 表格内分隔线
};
const c = (hex) => hex.replace("#", "");

// ── 通用边框对象 ──
const thinLine = { style: BorderStyle.SINGLE, size: 1, color: P.line };
const thickLine = { style: BorderStyle.SINGLE, size: 4, color: "000000" };

// ── safeText 防止 undefined/null ──
function safeText(value, placeholder) {
  if (value === undefined || value === null || value === "" ||
      String(value) === "NaN" || String(value) === "undefined") {
    return placeholder || "【请填写】";
  }
  return String(value);
}

// ── 字体配置 ──
const FONT = { ascii: "Calibri", eastAsia: "Microsoft YaHei" };
const FONT_HEI = { ascii: "Calibri", eastAsia: "SimHei" };
const FONT_SUN = { ascii: "Times New Roman", eastAsia: "SimSun" };

// ── 段落构造器 ──
function blank(spacingBefore = 0) {
  return new Paragraph({ spacing: { before: spacingBefore, line: 312 }, children: [] });
}

function docTitle(text) {
  // 文档大标题（居中、二号、加粗、不进 TOC）
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 200, after: 360, line: 552, lineRule: "atLeast" },
    children: [new TextRun({ text, bold: true, size: 44, color: c(P.primary), font: FONT_HEI })],
  });
}

function h1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 360, after: 160, line: 312 },
    children: [new TextRun({ text, bold: true, size: 32, color: c(P.primary), font: FONT_HEI })],
  });
}

function h2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 280, after: 120, line: 312 },
    children: [new TextRun({ text, bold: true, size: 28, color: c(P.primary), font: FONT_HEI })],
  });
}

function h3(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_3,
    spacing: { before: 220, after: 100, line: 312 },
    children: [new TextRun({ text, bold: true, size: 26, color: c(P.primary), font: FONT_HEI })],
  });
}

// 正文段落（首行缩进2字符，1.3倍行距，两端对齐）
function body(text) {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    indent: { firstLine: 480 },
    spacing: { line: 312, after: 60 },
    children: [new TextRun({ text, size: 24, color: c(P.body), font: FONT })],
  });
}

// 编号列表项（手动编号，避免 numbering 复用问题；首行缩进改为悬挂式）
function numItem(num, text) {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    indent: { left: 480, hanging: 480 },
    spacing: { line: 312, after: 60 },
    children: [
      new TextRun({ text: `${num}. `, bold: true, size: 24, color: c(P.body), font: FONT }),
      new TextRun({ text, size: 24, color: c(P.body), font: FONT }),
    ],
  });
}

// 列表项（子级，用 · 引导）
function bulletItem(text) {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    indent: { left: 720, hanging: 240 },
    spacing: { line: 312, after: 40 },
    children: [
      new TextRun({ text: "\u00b7 ", size: 24, color: c(P.body), font: FONT }),
      new TextRun({ text, size: 24, color: c(P.body), font: FONT }),
    ],
  });
}

// ── 表格构造辅助 ──
function tCell(text, opts = {}) {
  const {
    bold = false, align = AlignmentType.LEFT, fill = null,
    width = null, color = P.body, size = 22, valign = VerticalAlign.CENTER,
    fontObj = FONT,
  } = opts;
  const cellOpts = {
    children: [new Paragraph({
      alignment: align,
      spacing: { line: 288, before: 20, after: 20 },
      children: [new TextRun({ text: safeText(text), bold, size, color: c(color), font: fontObj })],
    })],
    margins: { top: 80, bottom: 80, left: 120, right: 120 },
    verticalAlign: valign,
  };
  if (fill) cellOpts.shading = { type: ShadingType.CLEAR, fill: c(fill) };
  if (width) cellOpts.width = { size: width, type: WidthType.PERCENTAGE };
  return new TableCell(cellOpts);
}

// 多段落单元格（用于评分细则里多条文字）
function tCellMulti(lines, opts = {}) {
  const {
    align = AlignmentType.LEFT, fill = null, width = null,
    color = P.body, size = 22, valign = VerticalAlign.CENTER, fontObj = FONT,
  } = opts;
  const paras = lines.map((ln, i) => new Paragraph({
    alignment: align,
    spacing: { line: 288, before: i === 0 ? 20 : 40, after: 20 },
    children: [new TextRun({ text: safeText(ln), size, color: c(color), font: fontObj })],
  }));
  const cellOpts = {
    children: paras,
    margins: { top: 80, bottom: 80, left: 120, right: 120 },
    verticalAlign: valign,
  };
  if (fill) cellOpts.shading = { type: ShadingType.CLEAR, fill: c(fill) };
  if (width) cellOpts.width = { size: width, type: WidthType.PERCENTAGE };
  return new TableCell(cellOpts);
}

// ── 文档内容构造 ──
const children = [];

// === 文档大标题 ===
children.push(docTitle("\u300a\u5fae\u4fe1\u5c0f\u7a0b\u5e8f\u7efc\u5408\u5b9e\u8bad\u2014\u2014AI \u8d4b\u80fd\u53ef\u4e0a\u7ebf\u5c0f\u7a0b\u5e8f\u5f00\u53d1\u300b\u5b9e\u8bad\u4efb\u52a1\u4e66"));

// 副标题（文档名称）
children.push(new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { after: 320, line: 312 },
  children: [new TextRun({
    text: "\u6587\u6863\u540d\u79f0\uff1a\u5fae\u4fe1\u5c0f\u7a0b\u5e8f\u7efc\u5408\u5b9e\u8bad\u4efb\u52a1\u4e66",
    size: 24, color: c(P.secondary), font: FONT,
  })],
}));

// === 实训项目信息（填写表）===
children.push(h2("\u5b9e\u8bad\u9879\u76ee\u4fe1\u606f"));

// 项目信息用 2 列表格：左标签 + 右填写区（用下划线占位）
function infoRow(label, valuePlaceholder = "", labelWidth = 32, valueWidth = 68) {
  return new TableRow({
    cantSplit: true,
    children: [
      tCell(label, { bold: true, align: AlignmentType.LEFT, width: labelWidth, fill: P.surface }),
      tCell(valuePlaceholder, { align: AlignmentType.LEFT, width: valueWidth }),
    ],
  });
}

const infoTable = new Table({
  width: { size: 100, type: WidthType.PERCENTAGE },
  layout: TableLayoutType.FIXED,
  borders: {
    top: thinLine, bottom: thinLine, left: thinLine, right: thinLine,
    insideHorizontal: thinLine, insideVertical: thinLine,
  },
  rows: [
    infoRow("\u9879\u76ee\u81ea\u5b9a\u4e49\u540d\u79f0\uff1a", ""),
    infoRow("\u9879\u76ee\u5e94\u7528\u573a\u666f\uff08\u5c0f\u7ec4\u81ea\u4e3b\u8c03\u7814\u586b\u5199\uff09\uff1a", ""),
    infoRow("\u5c0f\u7ec4\u7f16\u53f7\uff1a", ""),
    infoRow("\u7ec4\u957f\uff1a", "\u8054\u7cfb\u7535\u8bdd\uff1a"),
    infoRow("\u7ec4\u5458 1\uff1a", "\u5206\u5de5\uff1a"),
    infoRow("\u7ec4\u5458 2\uff1a", "\u5206\u5de5\uff1a"),
    infoRow("\u7ec4\u5458 3\uff1a", "\u5206\u5de5\uff1a"),
    infoRow("\u7ec4\u5458 4\uff1a", "\u5206\u5de5\uff1a"),
    infoRow("\u6307\u5bfc\u6559\u5e08\uff1a", "\u65e5\u671f\uff1a"),
  ],
});
children.push(infoTable);

// === 一、实训总体要求 ===
children.push(h1("\u4e00\u3001\u5b9e\u8bad\u603b\u4f53\u8981\u6c42"));

children.push(h2("1. \u4e3b\u9898\u5b8c\u5168\u81ea\u4e3b\u5b9a\u5236"));
children.push(body("\u5c0f\u7ec4\u81ea\u4e3b\u8c03\u7814\u5e02\u573a\u9700\u6c42\uff0c\u81ea\u9009\u5c0f\u7a0b\u5e8f\u4e1a\u52a1\u573a\u666f\uff08\u6821\u56ed\u670d\u52a1\u3001\u7ebf\u4e0a\u5546\u57ce\u3001\u95e8\u5e97\u9884\u7ea6\u3001\u4fbf\u6c11\u5de5\u5177\u3001\u6587\u65c5\u6253\u5361\u3001\u5ba0\u7269\u670d\u52a1\u3001\u5b66\u4e60\u5de5\u5177\u3001\u540c\u57ce\u8d44\u8baf\u7b49\u4e0d\u9650\uff09\uff0c\u6559\u5e08\u4ec5\u63d0\u4f9b\u53ef\u884c\u6027\u6307\u5bfc\uff0c\u4e0d\u7edf\u4e00\u89c4\u5b9a\u9898\u76ee\u3002"));

children.push(h2("2. \u5f3a\u5236\u96c6\u6210 AI \u80fd\u529b"));
children.push(body("\u5fc5\u987b\u5bf9\u63a5\u7b2c\u4e09\u65b9 AI \u5f00\u653e\u63a5\u53e3\uff08\u5927\u8bed\u8a00\u5bf9\u8bdd\u3001\u6587\u751f\u56fe\u3001\u56fe\u50cf\u8bc6\u522b\u3001\u6587\u672c\u603b\u7ed3\u3001\u8bed\u97f3 AI \u4efb\u9009\u81f3\u5c11\u4e00\u7c7b\u4f5c\u4e3a\u6838\u5fc3\u529f\u80fd\uff09\uff1bAPI \u5bc6\u94a5\u7edf\u4e00\u901a\u8fc7\u4e91\u51fd\u6570\u4e2d\u8f6c\uff0c\u7981\u6b62\u524d\u7aef\u660e\u6587\u66b4\u9732\u5bc6\u94a5\u3002"));

children.push(h2("3. \u53ef\u6b63\u5f0f\u63d0\u4ea4\u5fae\u4fe1\u5e73\u53f0\u4e0a\u7ebf"));
children.push(body("\u9879\u76ee\u5b8c\u6210\u540e\uff0c\u4f7f\u7528\u5c0f\u7a0b\u5e8f\u6d4b\u8bd5\u53f7\u53ef\u76f4\u63a5\u63d0\u4ea4\u5fae\u4fe1\u5b98\u65b9\u5ba1\u6838\uff0c\u6ee1\u8db3\u4e0a\u7ebf\u5168\u90e8\u5408\u89c4\u3001\u6027\u80fd\u3001\u5185\u5bb9\u89c4\u8303\u8981\u6c42\uff0c\u5b8c\u6574\u590d\u523b\u4f01\u4e1a\u8f6f\u4ef6\u4ece\u9700\u6c42\u5230\u4e0a\u7ebf\u4ea4\u4ed8\u5168\u6d41\u7a0b\u3002"));

children.push(h2("4. \u7edf\u4e00\u6280\u672f\u6808"));
children.push(body("\u5fae\u4fe1\u539f\u751f\u5c0f\u7a0b\u5e8f\u6846\u67b6 + \u4e91\u5f00\u53d1\uff08\u4e91\u6570\u636e\u5e93\u3001\u4e91\u5b58\u50a8\u3001\u4e91\u51fd\u6570\uff09\uff0c\u7981\u6b62\u7eaf\u9759\u6001\u65e0\u4e91\u7aef\u6570\u636e\u9879\u76ee\u3002"));

// === 二、三大模块硬性开发规范 ===
children.push(h1("\u4e8c\u3001\u4e09\u5927\u6a21\u5757\u786c\u6027\u5f00\u53d1\u89c4\u8303"));

// 模块1
children.push(h2("\u6a21\u5757 1\uff1a\u57fa\u7840\u4e1a\u52a1\u5f00\u53d1"));
children.push(numItem(1, "\u7528\u6237\u767b\u5f55\u4f53\u7cfb\uff1a\u5fae\u4fe1\u4e00\u952e\u6388\u6743\u767b\u5f55\uff0c\u4e91\u7aef\u5b58\u50a8\u7528\u6237\u4fe1\u606f\uff1b\u533a\u5206\u666e\u901a\u7528\u6237\uff0f\u7ba1\u7406\u5458\u53cc\u89d2\u8272\uff0c\u4e91\u51fd\u6570\u5b8c\u6210\u6743\u9650\u6821\u9a8c\u3002"));
children.push(numItem(2, "\u5b8c\u6574\u4e1a\u52a1\u95ed\u73af\uff1a\u6839\u636e\u81ea\u9009\u4e3b\u9898\u5b9e\u73b0\u5b8c\u6574\u4e1a\u52a1\u6d41\u7a0b\uff08\u5546\u57ce\uff1a\u5546\u54c1\uff0d\u8d2d\u7269\u8f66\uff0d\u4e0b\u5355\uff0d\u8ba2\u5355\uff1b\u9884\u7ea6\u7c7b\uff1a\u9009\u670d\u52a1\uff0d\u9884\u7ea6\uff0d\u6211\u7684\u9884\u7ea6\uff1b\u4fe1\u606f\u53d1\u5e03\u7c7b\uff1a\u53d1\u5e03\uff0d\u6d4f\u89c8\uff0d\u6536\u85cf\uff0d\u8bc4\u8bba\u7b49\uff09\u3002"));
children.push(numItem(3, "\u6570\u636e\u6301\u4e45\u5316\u89c4\u5219\uff1a\u4e1a\u52a1\u6570\u636e\u3001\u7528\u6237\u64cd\u4f5c\u8bb0\u5f55\u3001AI \u4ea4\u4e92\u8bb0\u5f55\u5168\u90e8\u5b58\u5165\u4e91\u6570\u636e\u5e93\uff1b\u7528\u6237\u4e0a\u4f20\u56fe\u7247\u3001AI \u751f\u6210\u7d20\u6750\u7edf\u4e00\u4e0a\u4f20\u4e91\u5b58\u50a8\uff0c\u7981\u6b62\u672c\u5730\u5b58\u653e\u5927\u56fe\u8d44\u6e90\u3002"));
children.push(numItem(4, "\u901a\u7528\u4ea4\u4e92\u6807\u51c6\uff1aTab \u5207\u6362\u680f\u3001\u4e0b\u62c9\u5237\u65b0\u3001\u4e0a\u62c9\u52a0\u8f7d\u66f4\u591a\u3001\u5f39\u7a97\u63d0\u793a\u3001\u8868\u5355\u6821\u9a8c\u3001\u7a7a\u9875\u9762\u63d0\u793a\u3001\u52a0\u8f7d\u52a8\u753b\u3002"));
children.push(numItem(5, "\u5de5\u7a0b\u5316\u4ee3\u7801\u8981\u6c42\uff1a\u5c01\u88c5\u516c\u5171\u81ea\u5b9a\u4e49\u7ec4\u4ef6\u3001\u9875\u9762\u5206\u5305\u52a0\u8f7d\u3001\u7edf\u4e00\u5de5\u5177\u7c7b js \u5c01\u88c5\uff0c\u4ee3\u7801\u89c4\u8303\u3001\u5173\u952e\u903b\u8f91\u6dfb\u52a0\u6ce8\u91ca\u3002"));

// 模块2 AI拓展
children.push(h2("\u6a21\u5757 2\uff1aAI \u62d3\u5c55\u529f\u80fd\uff08\u9879\u76ee\u52a0\u5206\u9879\uff0c\u9009\u505a\uff09"));
children.push(body("\u81f3\u5c11\u5b9e\u73b0 1 \u7c7b AI \u529f\u80fd\uff0c\u53ef\u81ea\u7531\u7ec4\u5408\uff1a"));
children.push(numItem(1, "AI \u5bf9\u8bdd\u95ee\u7b54\uff1a\u667a\u80fd\u5ba2\u670d\u3001\u573a\u666f\u5316 AI \u7b54\u7591\u3001\u667a\u80fd\u54a8\u8be2\uff1b"));
children.push(numItem(2, "\u56fe\u50cf\u7c7b AI\uff1a\u62cd\u7167\u7269\u54c1\u8bc6\u522b\u3001\u6587\u751f\u56fe\u3001\u56fe\u7247\u98ce\u683c\u8f6c\u6362\u3001AI \u81ea\u52a8\u751f\u6210\u5ba3\u4f20\u6d77\u62a5\uff1b"));
children.push(numItem(3, "\u6587\u672c\u7c7b AI\uff1aAI \u81ea\u52a8\u751f\u6210\u6587\u6848\u3001\u957f\u6587\u672c\u603b\u7ed3\u3001\u9700\u6c42\u667a\u80fd\u89e3\u6790\uff1b"));
children.push(numItem(4, "\u8bed\u97f3\u7c7b AI\uff1a\u8bed\u97f3\u8f93\u5165\u63d0\u95ee\u3001AI \u8bed\u97f3\u64ad\u62a5\u56de\u7b54\u3002"));
children.push(new Paragraph({
  alignment: AlignmentType.JUSTIFIED,
  indent: { left: 480, hanging: 480 },
  spacing: { line: 312, before: 120, after: 60 },
  children: [
    new TextRun({ text: "\u5b89\u5168\u5f3a\u5236\u89c4\u5219\uff1a", bold: true, size: 24, color: c(P.body), font: FONT }),
    new TextRun({ text: "\u6240\u6709 AI \u63a5\u53e3\u8bf7\u6c42\u7531\u4e91\u51fd\u6570\u8f6c\u53d1\uff0c\u524d\u7aef\u4e0d\u5b58\u653e\u4efb\u4f55 API \u5bc6\u94a5\u3002", size: 24, color: c(P.body), font: FONT }),
  ],
}));

// 模块3 合规
children.push(h2("\u6a21\u5757 3\uff1a\u4e0a\u7ebf\u5408\u89c4\u786c\u6027\u6807\u51c6\uff08\u4e0d\u8fbe\u6807\u4e0d\u4e88\u901a\u8fc7\u5b9e\u8bad\uff09"));
children.push(body("\u6a21\u62df\u4f01\u4e1a\u4e0a\u7ebf\u6574\u6539\u6d41\u7a0b\uff0c\u5168\u90e8\u6761\u6b3e\u5fc5\u987b\u5b9e\u73b0\uff1a"));
children.push(numItem(1, "\u9690\u79c1\u5408\u89c4\uff1a\u5c0f\u7a0b\u5e8f\u542f\u52a8\u5f39\u51fa\u300a\u7528\u6237\u9690\u79c1\u4fdd\u62a4\u63d0\u793a\u300b\uff0c\u6388\u6743\u524d\u8bf4\u660e\u5934\u50cf\u3001\u6635\u79f0\u3001\u5b9a\u4f4d\u7b49\u4fe1\u606f\u4f7f\u7528\u7528\u9014\uff1b"));
children.push(numItem(2, "\u5185\u5bb9\u98ce\u63a7\uff1a\u7528\u6237\u8bc4\u8bba\u3001\u52a8\u6001\u3001AI \u751f\u6210\u5185\u5bb9\u589e\u52a0\u57fa\u7840\u654f\u611f\u8bcd\u8fc7\u6ee4\u903b\u8f91\uff0c\u65e0\u6d89\u653f\u3001\u4f4e\u4fd7\u3001\u8fdd\u89c4\u56fe\u6587\uff1b"));
children.push(numItem(3, "\u7248\u6743\u89c4\u8303\uff1aAI \u81ea\u52a8\u751f\u6210\u7d20\u6750\u9875\u9762\u589e\u52a0\u7248\u6743\u4f7f\u7528\u63d0\u793a\uff1b\u5546\u7528\u7c7b\u5c0f\u7a0b\u5e8f\u6807\u6ce8\u7d20\u6750\u6765\u6e90\uff1b"));
children.push(numItem(4, "\u6570\u636e\u5b89\u5168\uff1a\u624b\u673a\u53f7\u3001\u8eab\u4efd\u8bc1\u7b49\u654f\u611f\u4fe1\u606f\u8131\u654f\u663e\u793a\uff0c\u6e05\u9664\u63a7\u5236\u53f0\u4f1a\u5168\u6253\u5370\uff0c\u6e05\u9664\u6240\u6709\u53ef\u8bc6\u522b\u7528\u6237\u654f\u611f\u4fe1\u606f\uff1b"));
children.push(numItem(5, "\u6027\u80fd\u89c4\u8303\uff1a\u9875\u9762\u52a0\u8f7d\u901f\u5ea6 \u22643s\uff0c\u6838\u5fc3\u529f\u80fd\u54cd\u5e94 \u22641s\uff0c\u907f\u514d\u63a7\u5236\u53f0\u62a5\u9519\uff1b"));
children.push(numItem(6, "\u7528\u6237\u4f53\u9a8c\uff1a\u9002\u914d iPhone/Android \u5168\u673a\u578b\uff0c\u652f\u6301\u6a2a\u7ad6\u5c4f\u5207\u6362\uff0c\u9002\u914d\u5fae\u4fe1\u7248\u672c\u66f4\u65b0\uff1b"));
children.push(numItem(7, "\u8fd0\u8425\u89c4\u8303\uff1a\u63d0\u4f9b\u5c0f\u7a0b\u5e8f\u540e\u53f0\u6570\u636e\u770b\u677f\uff08\u7528\u6237\u589e\u957f\u3001\u529f\u80fd\u4f7f\u7528\u7387\u3001AI \u8c03\u7528\u6b21\u6570\uff09\uff0c\u652f\u6301\u5bfc\u51fa\u62a5\u8868\u3002"));

// === 三、交付要求 ===
children.push(h1("\u4e09\u3001\u4ea4\u4ed8\u8981\u6c42"));

children.push(h2("1. \u4ea4\u4ed8\u7269\u6e05\u5355"));
children.push(bulletItem("\u6e90\u4ee3\u7801\uff08\u542b\u4e91\u51fd\u6570\u3001\u524d\u7aef\u9875\u9762\u3001\u914d\u7f6e\u6587\u4ef6\uff09\uff1b"));
children.push(bulletItem("\u5c0f\u7a0b\u5e8f\u6d4b\u8bd5\u53f7\u5ba1\u6838\u901a\u8fc7\u622a\u56fe\uff1b"));
children.push(bulletItem("\u9879\u76ee\u6587\u6863\uff08\u9700\u6c42\u5206\u6790\u3001\u8bbe\u8ba1\u8bf4\u660e\u3001\u6d4b\u8bd5\u62a5\u544a\u3001\u7528\u6237\u624b\u518c\uff09\uff1b"));
children.push(bulletItem("AI \u63a5\u53e3\u4f7f\u7528\u8bf4\u660e\uff08\u542b\u5bc6\u94a5\u914d\u7f6e\u6307\u5357\uff09\u3002"));

children.push(h2("2. \u4ea4\u4ed8\u65f6\u95f4"));
children.push(body("\u9879\u76ee\u5b8c\u6210\u540e 3 \u4e2a\u5de5\u4f5c\u65e5\u5185\u63d0\u4ea4\u81f3\u6307\u5b9a\u5e73\u53f0\u3002"));

children.push(h2("3. \u4ea4\u4ed8\u6807\u51c6"));
children.push(bulletItem("\u4ee3\u7801\u7b26\u5408\u6a21\u5757 1\u20133 \u6240\u6709\u89c4\u8303\uff1b"));
children.push(bulletItem("\u5c0f\u7a0b\u5e8f\u53ef\u6b63\u5e38\u4e0a\u7ebf\uff08\u901a\u8fc7\u5fae\u4fe1\u5b98\u65b9\u5ba1\u6838\uff09\uff1b"));
children.push(bulletItem("\u6587\u6863\u5b8c\u6574\u3001\u903b\u8f91\u6e05\u6670\uff0c\u65e0\u9519\u522b\u5b57\u6216\u683c\u5f0f\u9519\u8bef\u3002"));

// === 四、评分标准（维度占比）===
children.push(h1("\u56db\u3001\u8bc4\u5206\u6807\u51c6"));

// 评分标准表格
const scoreStdTable = new Table({
  width: { size: 100, type: WidthType.PERCENTAGE },
  layout: TableLayoutType.FIXED,
  borders: {
    top: thinLine, bottom: thinLine, left: thinLine, right: thinLine,
    insideHorizontal: thinLine, insideVertical: thinLine,
  },
  rows: [
    new TableRow({
      tableHeader: true, cantSplit: true,
      children: [
        tCell("\u8bc4\u5206\u7ef4\u5ea6", { bold: true, align: AlignmentType.CENTER, fill: P.accent, color: "FFFFFF", width: 30 }),
        tCell("\u6743\u91cd", { bold: true, align: AlignmentType.CENTER, fill: P.accent, color: "FFFFFF", width: 16 }),
        tCell("\u8bc4\u5206\u8981\u70b9", { bold: true, align: AlignmentType.CENTER, fill: P.accent, color: "FFFFFF", width: 54 }),
      ],
    }),
    new TableRow({ cantSplit: true, children: [
      tCell("\u4e3b\u9898\u521b\u65b0\u6027", { width: 30 }),
      tCell("20%", { align: AlignmentType.CENTER, width: 16 }),
      tCell("\u4e1a\u52a1\u573a\u666f\u9009\u62e9\u662f\u5426\u8d34\u5408\u5e02\u573a\u9700\u6c42\uff0c\u662f\u5426\u6709\u5dee\u5f02\u5316\u4f18\u52bf", { width: 54 }),
    ]}),
    new TableRow({ cantSplit: true, children: [
      tCell("AI \u529f\u80fd\u5b9e\u73b0", { width: 30, fill: P.altRow }),
      tCell("30%", { align: AlignmentType.CENTER, width: 16, fill: P.altRow }),
      tCell("AI \u63a5\u53e3\u96c6\u6210\u662f\u5426\u6b63\u786e\uff0c\u529f\u80fd\u662f\u5426\u7a33\u5b9a\uff0c\u7528\u6237\u4f53\u9a8c\u662f\u5426\u6d41\u7545", { width: 54, fill: P.altRow }),
    ]}),
    new TableRow({ cantSplit: true, children: [
      tCell("\u6280\u672f\u89c4\u8303\u6027", { width: 30 }),
      tCell("20%", { align: AlignmentType.CENTER, width: 16 }),
      tCell("\u4ee3\u7801\u662f\u5426\u7b26\u5408\u5fae\u4fe1\u539f\u751f\u6846\u67b6\u8981\u6c42\uff0c\u4e91\u5f00\u53d1\u4f7f\u7528\u662f\u5426\u5408\u89c4", { width: 54 }),
    ]}),
    new TableRow({ cantSplit: true, children: [
      tCell("\u5408\u89c4\u6027", { width: 30, fill: P.altRow }),
      tCell("15%", { align: AlignmentType.CENTER, width: 16, fill: P.altRow }),
      tCell("\u662f\u5426\u6ee1\u8db3\u6a21\u5757 3 \u6240\u6709\u786c\u6027\u6807\u51c6", { width: 54, fill: P.altRow }),
    ]}),
    new TableRow({ cantSplit: true, children: [
      tCell("\u4ea4\u4ed8\u5b8c\u6574\u6027", { width: 30 }),
      tCell("15%", { align: AlignmentType.CENTER, width: 16 }),
      tCell("\u662f\u5426\u6309\u65f6\u63d0\u4ea4\u6240\u6709\u4ea4\u4ed8\u7269\uff0c\u6587\u6863\u662f\u5426\u89c4\u8303", { width: 54 }),
    ]}),
  ],
});
children.push(new Paragraph({ keepNext: true, spacing: { before: 120, after: 80, line: 312 },
  children: [new TextRun({ text: "\u8868 1  \u8bc4\u5206\u6807\u51c6\u7ef4\u5ea6\u4e0e\u6743\u91cd", bold: true, size: 21, color: c(P.body), font: FONT })] }));
children.push(scoreStdTable);

// === 五、企业开发流程式评分标准（总分100分）===
// PageBreak 附着在带内容的段落上，避免空段落 + PageBreak 产生空白页
children.push(new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { before: 200, after: 160, line: 312 },
  children: [
    new TextRun({ text: "\u2014\u2014 \u4ee5\u4e0b\u4e3a\u4f01\u4e1a\u5f00\u53d1\u6d41\u7a0b\u5f0f\u8bc4\u5206\u660e\u7ec6\u8868 \u2014\u2014", size: 22, color: c(P.secondary), font: FONT, italics: true }),
    new PageBreak(),
  ],
}));
children.push(h1("\u4e94\u3001\u4f01\u4e1a\u5f00\u53d1\u6d41\u7a0b\u5f0f\u8bc4\u5206\u6807\u51c6\uff08\u603b\u5206 100 \u5206\uff09"));

// ── 模块1评分：前期需求与设计阶段（30分）──
children.push(h2("\u6a21\u5757 1\uff1a\u524d\u671f\u9700\u6c42\u4e0e\u8bbe\u8ba1\u9636\u6bb5\uff0830 \u5206\uff09"));
const m1 = new Table({
  width: { size: 100, type: WidthType.PERCENTAGE },
  layout: TableLayoutType.FIXED,
  borders: { top: thinLine, bottom: thinLine, left: thinLine, right: thinLine, insideHorizontal: thinLine, insideVertical: thinLine },
  rows: [
    new TableRow({ tableHeader: true, cantSplit: true, children: [
      tCell("\u8bc4\u5206\u7ec6\u5219", { bold: true, align: AlignmentType.CENTER, fill: P.accent, color: "FFFFFF", width: 18 }),
      tCell("\u5206\u503c\u533a\u95f4", { bold: true, align: AlignmentType.CENTER, fill: P.accent, color: "FFFFFF", width: 82 }),
    ]}),
    new TableRow({ cantSplit: true, children: [
      tCell("20\uff5e30", { bold: true, align: AlignmentType.CENTER, width: 18 }),
      tCell("\u5e02\u573a\u8c03\u7814\u5145\u5206\uff0c\u7ade\u54c1\u5bf9\u6bd4\u5b8c\u6574\uff1b\u539f\u578b\u8986\u76d6\u5168\u90e8\u9875\u9762\uff0c\u8df3\u8f6c\u903b\u8f91\u6e05\u6670\uff1b\u6570\u636e\u5e93\u7ed3\u6784\u8bbe\u8ba1\u5408\u7406\uff0c\u65e0\u5197\u4f59\u5b57\u6bb5\u3001\u65e0\u8bbe\u8ba1\u7f3a\u9677", { width: 82 }),
    ]}),
    new TableRow({ cantSplit: true, children: [
      tCell("10\uff5e20", { bold: true, align: AlignmentType.CENTER, width: 18, fill: P.altRow }),
      tCell("\u5177\u5907\u57fa\u7840\u9700\u6c42\u6587\u6863\u4e0e\u539f\u578b\uff0c\u4f46\u5206\u6790\u5185\u5bb9\u7b80\u7565\uff1b\u6570\u636e\u5e93\u8bbe\u8ba1\u5b58\u5728\u5c11\u91cf\u4e0d\u5408\u7406\u5b57\u6bb5\uff0c\u5b58\u5728\u9875\u9762\u7f3a\u5931", { width: 82, fill: P.altRow }),
    ]}),
    new TableRow({ cantSplit: true, children: [
      tCell("\uff1c10", { bold: true, align: AlignmentType.CENTER, width: 18 }),
      tCell("\u65e0\u5e02\u573a\u8c03\u7814\u3001\u539f\u578b\u6b8b\u7f3a\uff1b\u672a\u505a\u6570\u636e\u5e93\u8bbe\u8ba1\uff0c\u76f4\u63a5\u4e0a\u624b\u7f16\u5199\u4ee3\u7801", { width: 82 }),
    ]}),
  ],
});
children.push(m1);

// ── 模块2评分：小程序业务开发（40分）──
children.push(h2("\u6a21\u5757 2\uff1a\u5c0f\u7a0b\u5e8f\u4e1a\u52a1\u5f00\u53d1\uff0840 \u5206\uff09"));
const m2 = new Table({
  width: { size: 100, type: WidthType.PERCENTAGE },
  layout: TableLayoutType.FIXED,
  borders: { top: thinLine, bottom: thinLine, left: thinLine, right: thinLine, insideHorizontal: thinLine, insideVertical: thinLine },
  rows: [
    new TableRow({ tableHeader: true, cantSplit: true, children: [
      tCell("\u8bc4\u5206\u7ec6\u5219", { bold: true, align: AlignmentType.CENTER, fill: P.accent, color: "FFFFFF", width: 18 }),
      tCell("\u5206\u503c\u533a\u95f4", { bold: true, align: AlignmentType.CENTER, fill: P.accent, color: "FFFFFF", width: 82 }),
    ]}),
    new TableRow({ cantSplit: true, children: [
      tCell("30\uff5e40", { bold: true, align: AlignmentType.CENTER, width: 18 }),
      tCellMulti([
        "\u767b\u5f55\u3001\u89d2\u8272\u6743\u9650\u3001\u5b8c\u6574\u4e1a\u52a1\u95ed\u73af\u5168\u90e8\u5b9e\u73b0\uff1b\u4e91\u6570\u636e\u5e93\u589e\u5220\u6539\u67e5\u7a33\u5b9a\u65e0 Bug\uff1b",
        "\u7ec4\u4ef6\u5c01\u88c5\u5408\u7406\u3001\u5206\u5305\u4f18\u5316\u5230\u4f4d\uff0c\u4ee3\u7801\u7ed3\u6784\u6e05\u6670\u3001\u9875\u9762\u52a0\u8f7d\u6d41\u7545\uff0c\u7528\u6237\u4f53\u9a8c\u826f\u597d\uff0c\u6ee1\u8db3\u9700\u6c42\u4e14\u6709\u4e00\u5b9a\u521b\u65b0",
      ], { width: 82 }),
    ]}),
    new TableRow({ cantSplit: true, children: [
      tCell("10\uff5e20", { bold: true, align: AlignmentType.CENTER, width: 18, fill: P.altRow }),
      tCellMulti([
        "\u5177\u5907\u57fa\u7840\u4e1a\u52a1\u529f\u80fd\uff0c\u4f46\u90e8\u5206\u6838\u5fc3\u6a21\u5757\uff08\u5982\u767b\u5f55\u3001\u89d2\u8272\u6743\u9650\uff09\u7f3a\u5931\u6216\u529f\u80fd\u4e0d\u5b8c\u5584\uff1b",
        "\u4e91\u6570\u636e\u5e93\u8bbe\u8ba1\u5b58\u5728\u5c11\u91cf\u4e0d\u5408\u7406\uff0c\u7ec4\u4ef6\u5c01\u88c5\u3001\u5206\u5305\u7b49\u4f18\u5316\u4e0d\u8db3\uff1b\u4ee3\u7801\u7ed3\u6784\u8f83\u6e05\u6670\uff0c\u754c\u9762\u57fa\u672c\u53ef\u7528\uff0c\u7528\u6237\u4f53\u9a8c\u4e00\u822c",
      ], { width: 82, fill: P.altRow }),
    ]}),
    new TableRow({ cantSplit: true, children: [
      tCell("\uff1c10", { bold: true, align: AlignmentType.CENTER, width: 18 }),
      tCell("\u4e1a\u52a1\u529f\u80fd\u4e25\u91cd\u7f3a\u5931\uff0c\u6838\u5fc3\u6a21\u5757\uff08\u767b\u5f55\u3001\u89d2\u8272\u6743\u9650\u3001\u4e1a\u52a1\u95ed\u73af\u7b49\uff09\u672a\u5b9e\u73b0\uff1b\u4e91\u6570\u636e\u5e93\u8bbe\u8ba1\u4e0d\u5408\u7406\u6216\u672a\u4f7f\u7528\uff1b\u4ee3\u7801\u6df7\u4e71\u3001\u754c\u9762\u7c97\u7cd9\uff0c\u65e0\u6cd5\u6ee1\u8db3\u6838\u5fc3\u9700\u6c42\uff0c\u7528\u6237\u4f53\u9a8c\u5dee", { width: 82 }),
    ]}),
  ],
});
children.push(m2);

// ── 模块3评分：上线合规、性能与代码规范（18分）──
children.push(h2("\u6a21\u5757 3\uff1a\u4e0a\u7ebf\u5408\u89c4\u3001\u6027\u80fd\u4e0e\u4ee3\u7801\u89c4\u8303\uff0818 \u5206\uff09"));
const m3 = new Table({
  width: { size: 100, type: WidthType.PERCENTAGE },
  layout: TableLayoutType.FIXED,
  borders: { top: thinLine, bottom: thinLine, left: thinLine, right: thinLine, insideHorizontal: thinLine, insideVertical: thinLine },
  rows: [
    new TableRow({ tableHeader: true, cantSplit: true, children: [
      tCell("\u8bc4\u5206\u7ec6\u5219", { bold: true, align: AlignmentType.CENTER, fill: P.accent, color: "FFFFFF", width: 18 }),
      tCell("\u5206\u503c\u533a\u95f4", { bold: true, align: AlignmentType.CENTER, fill: P.accent, color: "FFFFFF", width: 82 }),
    ]}),
    new TableRow({ cantSplit: true, children: [
      tCell("14\uff5e18", { bold: true, align: AlignmentType.CENTER, width: 18 }),
      tCell("\u5168\u90e8\u4e0a\u7ebf\u89c4\u8303\u8fbe\u6807\uff1a\u9690\u79c1\u5f39\u7a97\u3001\u654f\u611f\u8bcd\u8fc7\u6ee4\u3001\u6570\u636e\u8131\u654f\u3001\u5206\u5305\u4f18\u5316\u3001\u7edf\u4e00\u4e91\u5b58\u50a8\u7ba1\u7406\uff1b\u4ee3\u7801\u6ce8\u91ca\u5b8c\u6574\u3001\u547d\u540d\u89c4\u8303\uff0c\u65e0\u5197\u4f59\u8d44\u6e90\uff0c\u6ee1\u8db3\u5fae\u4fe1\u521d\u5ba1\u6807\u51c6", { width: 82 }),
    ]}),
    new TableRow({ cantSplit: true, children: [
      tCell("9\uff5e13", { bold: true, align: AlignmentType.CENTER, width: 18, fill: P.altRow }),
      tCell("\u7f3a\u5931 1\uff5e2 \u9879\u5408\u89c4\u8981\u6c42\uff08\u65e0\u9690\u79c1\u5f39\u7a97 / \u5927\u91cf\u672c\u5730\u56fe\u7247\uff09\uff1b\u4ee3\u7801\u65e0\u6ce8\u91ca\uff0c\u9875\u9762\u52a0\u8f7d\u7f13\u6162\uff0c\u7b80\u5355\u4fee\u6539\u540e\u53ef\u63d0\u4ea4\u4e0a\u7ebf", { width: 82, fill: P.altRow }),
    ]}),
    new TableRow({ cantSplit: true, children: [
      tCell("\uff1c9", { bold: true, align: AlignmentType.CENTER, width: 18 }),
      tCell("\u591a\u9879\u5408\u89c4\u6761\u6b3e\u7f3a\u5931\uff0c\u5b58\u5728\u8fdd\u89c4\u98ce\u9669\uff1b\u5927\u91cf\u672c\u5730\u9759\u6001\u8d44\u6e90\u3001\u63a7\u5236\u53f0\u6301\u7eed\u62a5\u9519\uff0c\u65e0\u6cd5\u901a\u8fc7\u4e0a\u7ebf\u521d\u5ba1", { width: 82 }),
    ]}),
  ],
});
children.push(m3);

// ── 模块4评分：交付文档、测试与答辩展示（12分）──
children.push(h2("\u6a21\u5757 4\uff1a\u4ea4\u4ed8\u6587\u6863\u3001\u6d4b\u8bd5\u4e0e\u7b54\u8fa9\u5c55\u793a\uff0812 \u5206\uff09"));
const m4 = new Table({
  width: { size: 100, type: WidthType.PERCENTAGE },
  layout: TableLayoutType.FIXED,
  borders: { top: thinLine, bottom: thinLine, left: thinLine, right: thinLine, insideHorizontal: thinLine, insideVertical: thinLine },
  rows: [
    new TableRow({ tableHeader: true, cantSplit: true, children: [
      tCell("\u8bc4\u5206\u7ec6\u5219", { bold: true, align: AlignmentType.CENTER, fill: P.accent, color: "FFFFFF", width: 18 }),
      tCell("\u5206\u503c\u533a\u95f4", { bold: true, align: AlignmentType.CENTER, fill: P.accent, color: "FFFFFF", width: 82 }),
    ]}),
    new TableRow({ cantSplit: true, children: [
      tCell("10\uff5e12", { bold: true, align: AlignmentType.CENTER, width: 18 }),
      tCell("\u5168\u5957\u6587\u6863\u5b8c\u6574\u89c4\u8303\uff0c\u6d4b\u8bd5\u62a5\u544a\u5305\u542b\u5b8c\u6574 Bug \u4fee\u590d\u8bb0\u5f55\uff1b\u73b0\u573a\u6f14\u793a\u7a33\u5b9a\u6d41\u7545\uff0c\u7b54\u8fa9\u903b\u8f91\u6e05\u6670\u3001\u56e2\u961f\u5206\u5de5\u5408\u7406\uff0c\u5b8c\u6574\u56de\u7b54\u8bc4\u59d4\u63d0\u95ee", { width: 82 }),
    ]}),
    new TableRow({ cantSplit: true, children: [
      tCell("5\uff5e9", { bold: true, align: AlignmentType.CENTER, width: 18, fill: P.altRow }),
      tCell("\u6587\u6863\u57fa\u672c\u5b8c\u6574\uff0c\u6d4b\u8bd5\u62a5\u544a\u7f3a\u5c11 Bug \u4fee\u590d\u8bb0\u5f55\uff1b\u73b0\u573a\u6f14\u793a\u51fa\u73b0\u8f7b\u5fae\u5361\u987f\uff0c\u7b54\u8fa9\u903b\u8f91\u57fa\u672c\u6e05\u6670\uff0c\u56e2\u961f\u5206\u5de5\u5b58\u5728\u5c0f\u5e45\u6df7\u4e71", { width: 82, fill: P.altRow }),
    ]}),
    new TableRow({ cantSplit: true, children: [
      tCell("\uff1c5", { bold: true, align: AlignmentType.CENTER, width: 18 }),
      tCell("\u6587\u6863\u5927\u91cf\u7f3a\u5931\uff0c\u6d4b\u8bd5\u62a5\u544a\u5f62\u540c\u865a\u8bbe\uff1b\u73b0\u573a\u6f14\u793a\u51fa\u73b0\u5d29\u6e83\uff0c\u7b54\u8fa9\u903b\u8f91\u6df7\u4e71\uff0c\u65e0\u6cd5\u56de\u7b54\u8bc4\u59d4\u63d0\u95ee", { width: 82 }),
    ]}),
  ],
});
children.push(m4);

// === 签署区 ===
children.push(blank(360));
const signTable = new Table({
  width: { size: 100, type: WidthType.PERCENTAGE },
  layout: TableLayoutType.FIXED,
  borders: {
    top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE },
    left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE },
    insideHorizontal: { style: BorderStyle.NONE }, insideVertical: { style: BorderStyle.NONE },
  },
  rows: [
    new TableRow({ cantSplit: true, children: [
      tCell("\u7f16\u5236\uff1a________________", { align: AlignmentType.LEFT, width: 50 }),
      tCell("\u5ba1\u6838\uff1a________________", { align: AlignmentType.LEFT, width: 50 }),
    ]}),
    new TableRow({ cantSplit: true, children: [
      tCell("\u65e5\u671f\uff1a______ \u5e74 ______ \u6708 ______ \u65e5", { align: AlignmentType.LEFT, width: 50 }),
      tCell("", { width: 50 }),
    ]}),
  ],
});
children.push(signTable);

// === 页脚说明 ===
children.push(blank(240));
children.push(new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { line: 312 },
  children: [new TextRun({
    text: "\u5fae\u4fe1\u5c0f\u7a0b\u5e8f\u7efc\u5408\u5b9e\u8bad\u2014\u2014AI \u8d4b\u80fd\u53ef\u4e0a\u7ebf\u5c0f\u7a0b\u5e8f\u5f00\u53d1",
    size: 20, color: c(P.secondary), font: FONT, italics: true,
  })],
}));

// ── Document ──
const doc = new Document({
  creator: "实训任务书生成",
  title: "微信小程序综合实训任务书",
  styles: {
    default: {
      document: {
        run: { font: FONT, size: 24, color: c(P.body) },
        paragraph: { spacing: { line: 312 } },
      },
      heading1: {
        run: { font: FONT_HEI, size: 32, bold: true, color: c(P.primary) },
        paragraph: { spacing: { before: 360, after: 160, line: 312 } },
      },
      heading2: {
        run: { font: FONT_HEI, size: 28, bold: true, color: c(P.primary) },
        paragraph: { spacing: { before: 280, after: 120, line: 312 } },
      },
      heading3: {
        run: { font: FONT_HEI, size: 26, bold: true, color: c(P.primary) },
        paragraph: { spacing: { before: 220, after: 100, line: 312 } },
      },
    },
  },
  sections: [{
    properties: {
      page: {
        size: { width: 11906, height: 16838 },
        margin: { top: 1440, bottom: 1440, left: 1701, right: 1417 },
      },
    },
    headers: {
      default: new Header({
        children: [new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({
            text: "\u5fae\u4fe1\u5c0f\u7a0b\u5e8f\u7efc\u5408\u5b9e\u8bad\u4efb\u52a1\u4e66",
            size: 18, color: c(P.secondary), font: FONT,
          })],
        })],
      }),
    },
    footers: {
      default: new Footer({
        children: [new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new TextRun({ text: "\u7b2c ", size: 18, color: c(P.secondary), font: FONT }),
            new TextRun({ children: [PageNumber.CURRENT], size: 18, color: c(P.secondary), font: FONT }),
            new TextRun({ text: " \u9875", size: 18, color: c(P.secondary), font: FONT }),
          ],
        })],
      }),
    },
    children,
  }],
});

Packer.toBuffer(doc).then((buf) => {
  const outPath = "D:\\vis\\weixigame\\09-任务书\\微信小程序综合实训任务书.docx";
  fs.writeFileSync(outPath, buf);
  console.log("✅ 文档已生成: " + outPath);
}).catch((err) => {
  console.error("❌ 生成失败:", err);
  process.exit(1);
});
