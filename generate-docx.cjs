const { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, TableRow, TableCell, Table, WidthType, BorderStyle } = require('docx');
const fs = require('fs');
const path = require('path');

function parseMdToDocx(mdContent, title) {
  const lines = mdContent.split('\n');
  const children = [];
  
  // Title
  children.push(new Paragraph({
    children: [new TextRun({ text: title, bold: true, size: 36, font: 'Microsoft YaHei' })],
    heading: HeadingLevel.TITLE,
    alignment: AlignmentType.CENTER,
    spacing: { after: 400 }
  }));

  let inTable = false;
  let tableRows = [];
  
  for (const line of lines) {
    const trimmed = line.trim();
    
    // Skip empty lines
    if (!trimmed) {
      if (inTable && tableRows.length > 0) {
        // End of table
        const table = buildTable(tableRows);
        if (table) children.push(table);
        tableRows = [];
        inTable = false;
      }
      continue;
    }
    
    // Table detection
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      // Skip separator rows
      if (/^\|[\s\-:|]+\|$/.test(trimmed)) continue;
      
      inTable = true;
      const cells = trimmed.split('|').filter(c => c.trim() !== '').map(c => c.trim());
      tableRows.push(cells);
      continue;
    } else if (inTable) {
      const table = buildTable(tableRows);
      if (table) children.push(table);
      tableRows = [];
      inTable = false;
    }
    
    // Horizontal rule
    if (trimmed === '---') {
      continue;
    }
    
    // Headings
    if (trimmed.startsWith('# ')) {
      children.push(new Paragraph({
        children: [new TextRun({ text: trimmed.slice(2), bold: true, size: 32, font: 'Microsoft YaHei' })],
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 400, after: 200 }
      }));
      continue;
    }
    if (trimmed.startsWith('## ')) {
      children.push(new Paragraph({
        children: [new TextRun({ text: trimmed.slice(3), bold: true, size: 28, font: 'Microsoft YaHei' })],
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 300, after: 150 }
      }));
      continue;
    }
    if (trimmed.startsWith('### ')) {
      children.push(new Paragraph({
        children: [new TextRun({ text: trimmed.slice(4), bold: true, size: 24, font: 'Microsoft YaHei' })],
        heading: HeadingLevel.HEADING_3,
        spacing: { before: 200, after: 100 }
      }));
      continue;
    }
    
    // Blockquote
    if (trimmed.startsWith('> ')) {
      children.push(new Paragraph({
        children: [new TextRun({ text: trimmed.slice(2), italics: true, size: 20, color: '666666', font: 'Microsoft YaHei' })],
        indent: { left: 720 },
        spacing: { after: 100 }
      }));
      continue;
    }
    
    // List items
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      const text = trimmed.slice(2);
      children.push(new Paragraph({
        children: parseInlineFormatting(text),
        bullet: { level: 0 },
        spacing: { after: 60 }
      }));
      continue;
    }
    
    if (/^\d+\.\s/.test(trimmed)) {
      const text = trimmed.replace(/^\d+\.\s/, '');
      children.push(new Paragraph({
        children: parseInlineFormatting(text),
        numbering: { reference: 'default-numbering', level: 0 },
        spacing: { after: 60 }
      }));
      continue;
    }
    
    // Regular paragraph
    children.push(new Paragraph({
      children: parseInlineFormatting(trimmed),
      spacing: { after: 100 }
    }));
  }
  
  // Flush remaining table
  if (inTable && tableRows.length > 0) {
    const table = buildTable(tableRows);
    if (table) children.push(table);
  }
  
  return children;
}

function parseInlineFormatting(text) {
  const runs = [];
  // Simple inline: **bold**, *italic*, `code`
  const regex = /(\*\*(.+?)\*\*|\*(.+?)\*|`(.+?)`|([^*`]+))/g;
  let match;
  while ((match = regex.exec(text)) !== null) {
    if (match[2]) {
      runs.push(new TextRun({ text: match[2], bold: true, size: 22, font: 'Microsoft YaHei' }));
    } else if (match[3]) {
      runs.push(new TextRun({ text: match[3], italics: true, size: 22, font: 'Microsoft YaHei' }));
    } else if (match[4]) {
      runs.push(new TextRun({ text: match[4], size: 20, font: 'Consolas', color: 'C7254E' }));
    } else if (match[5]) {
      runs.push(new TextRun({ text: match[5], size: 22, font: 'Microsoft YaHei' }));
    }
  }
  return runs.length > 0 ? runs : [new TextRun({ text: text, size: 22, font: 'Microsoft YaHei' })];
}

function buildTable(rows) {
  if (rows.length === 0) return null;
  
  const headerRow = rows[0];
  const dataRows = rows.slice(1);
  
  const tableRows = [];
  
  // Header row
  tableRows.push(new TableRow({
    children: headerRow.map(cell => new TableCell({
      children: [new Paragraph({
        children: [new TextRun({ text: cell, bold: true, size: 20, font: 'Microsoft YaHei', color: 'FFFFFF' })],
        spacing: { after: 0 }
      })],
      shading: { fill: '2080F0' },
      width: { size: Math.floor(100 / headerRow.length), type: WidthType.PERCENTAGE }
    })),
    tableHeader: true
  }));
  
  // Data rows
  for (let i = 0; i < dataRows.length; i++) {
    const row = dataRows[i];
    tableRows.push(new TableRow({
      children: row.map(cell => new TableCell({
        children: [new Paragraph({
          children: [new TextRun({ text: cell, size: 20, font: 'Microsoft YaHei' })],
          spacing: { after: 0 }
        })],
        shading: i % 2 === 0 ? { fill: 'F5F7FA' } : undefined,
        width: { size: Math.floor(100 / headerRow.length), type: WidthType.PERCENTAGE }
      }))
    }));
  }
  
  return new Table({
    rows: tableRows,
    width: { size: 100, type: WidthType.PERCENTAGE }
  });
}

async function generateDocx(mdFile, docxFile, title) {
  const mdContent = fs.readFileSync(mdFile, 'utf8');
  const children = parseMdToDocx(mdContent, title);
  
  const doc = new Document({
    sections: [{
      properties: {
        page: {
          margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 }
        }
      },
      children: children
    }]
  });
  
  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync(docxFile, buffer);
  console.log(`Generated: ${docxFile}`);
}

async function main() {
  const docsDir = path.join(__dirname, 'docs');
  
  await generateDocx(
    path.join(docsDir, '行业优秀九州标讯站对比报告.md'),
    path.join(docsDir, '行业优秀九州标讯站对比报告.docx'),
    '行业优秀九州标讯站对比报告'
  );
  
  await generateDocx(
    path.join(docsDir, '优化提升方案.md'),
    path.join(docsDir, '优化提升方案.docx'),
    'jiuzhoubiaoxun.com 优化提升方案'
  );
}

main().catch(console.error);
