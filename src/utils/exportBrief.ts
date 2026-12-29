import { jsPDF } from 'jspdf';
import { BriefProject, ClarificationQuestion } from '../types/project';

function sanitizeFilename(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'project-brief'
  );
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function formatQuestionsForClipboard(
  projectTitle: string,
  questions: ClarificationQuestion[]
): string {
  const groups: Array<{ key: 'high' | 'medium' | 'low'; label: string }> = [
    { key: 'high', label: 'High Priority' },
    { key: 'medium', label: 'Medium Priority' },
    { key: 'low', label: 'Low Priority' },
  ];

  const lines: string[] = [
    `Clarification Questions — ${projectTitle}`,
    `Generated on ${new Date().toLocaleDateString()}`,
    '',
  ];

  let idx = 1;
  for (const group of groups) {
    const items = questions.filter((q) => q.priority === group.key);
    if (items.length === 0) continue;
    lines.push(`${group.label}:`);
    for (const q of items) {
      const status = q.isAnswered ? '[Answered]' : '[Open]';
      lines.push(`${idx}. ${status} ${q.question}`);
      if (q.linkedRequirement) {
        lines.push(`   Context: ${q.linkedRequirement}`);
      }
      if (q.isAnswered && q.clientAnswer.trim()) {
        lines.push(`   Client Answer: ${q.clientAnswer.trim()}`);
      }
      idx++;
    }
    lines.push('');
  }

  return lines.join('\n').trim();
}

export function formatBriefAsMarkdown(project: BriefProject): string {
  const updated = new Date(project.updatedAt).toLocaleString();
  const lines: string[] = [
    `# ${project.title}`,
    '',
    `Status: ${project.status} | Last Updated: ${updated}`,
    project.finalizedAt
      ? `Finalized: ${new Date(project.finalizedAt).toLocaleString()}`
      : 'Finalized: No (Working Draft)',
    '',
    '---',
    '',
  ];

  for (const section of project.briefSections) {
    lines.push(`## ${section.order}. ${section.title}`);
    lines.push('');
    lines.push(section.content.trim() || 'To Be Confirmed');
    if (section.confirmedSources.length > 0) {
      lines.push('');
      lines.push(`*Sources: ${section.confirmedSources.join(', ')}*`);
    }
    lines.push('');
  }

  return lines.join('\n').trim() + '\n';
}

export function formatBriefAsText(project: BriefProject): string {
  const updated = new Date(project.updatedAt).toLocaleString();
  const divider = '='.repeat(64);
  const lines: string[] = [
    divider,
    project.title.toUpperCase(),
    `Status: ${project.status} | Updated: ${updated}`,
    divider,
    '',
  ];

  for (const section of project.briefSections) {
    lines.push(`${section.order}. ${section.title.toUpperCase()}`);
    lines.push('-'.repeat(Math.min(48, section.title.length + 4)));
    lines.push(section.content.trim() || 'To Be Confirmed');
    if (section.confirmedSources.length > 0) {
      lines.push(`Sources: ${section.confirmedSources.join(', ')}`);
    }
    lines.push('');
  }

  return lines.join('\n').trim() + '\n';
}

export function downloadBriefAsMarkdown(project: BriefProject): void {
  const md = formatBriefAsMarkdown(project);
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  triggerDownload(blob, `${sanitizeFilename(project.title)}-brief.md`);
}

export function downloadBriefAsText(project: BriefProject): void {
  const txt = formatBriefAsText(project);
  const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
  triggerDownload(blob, `${sanitizeFilename(project.title)}-brief.txt`);
}

export function downloadProjectAsJson(projects: BriefProject[], singleTitle?: string): void {
  const payload = singleTitle && projects.length === 1 ? projects[0] : projects;
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const filename = singleTitle
    ? `${sanitizeFilename(singleTitle)}-backup.json`
    : `briefready-workspace-${new Date().toISOString().slice(0, 10)}.json`;
  triggerDownload(blob, filename);
}

export function downloadBriefAsPdf(project: BriefProject): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 48;
  const maxWidth = pageWidth - margin * 2;
  let y = 56;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 54) {
      doc.addPage();
      y = 54;
    }
  };

  // Document Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  const titleLines = doc.splitTextToSize(project.title, maxWidth);
  doc.text(titleLines, margin, y);
  y += titleLines.length * 22 + 4;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  const metaLine = `BriefReady Project Brief  ·  Status: ${project.status}  ·  Updated: ${new Date(
    project.updatedAt
  ).toLocaleDateString()}`;
  doc.text(metaLine, margin, y);
  y += 16;

  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y, pageWidth - margin, y);
  y += 22;

  for (const section of project.briefSections) {
    ensureSpace(48);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(15, 23, 42);
    const heading = `${section.order}. ${section.title}`;
    const headingLines = doc.splitTextToSize(heading, maxWidth);
    doc.text(headingLines, margin, y);
    y += headingLines.length * 15 + 4;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(30, 41, 59);
    const bodyText = section.content.trim() || 'To Be Confirmed';
    const paragraphs = bodyText.split('\n');

    for (const para of paragraphs) {
      const trimmed = para.trim();
      if (!trimmed) {
        y += 6;
        continue;
      }
      const wrapped = doc.splitTextToSize(trimmed, maxWidth);
      for (const line of wrapped) {
        ensureSpace(16);
        doc.text(line, margin, y);
        y += 14;
      }
    }

    if (section.confirmedSources.length > 0) {
      ensureSpace(16);
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      const srcLine = doc.splitTextToSize(
        `Sources: ${section.confirmedSources.join(', ')}`,
        maxWidth
      );
      doc.text(srcLine, margin, y + 2);
      y += srcLine.length * 12 + 4;
    }

    y += 10;
  }

  // Footer page numbers
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Page ${i} of ${totalPages}`,
      pageWidth - margin,
      pageHeight - 28,
      { align: 'right' }
    );
  }

  doc.save(`${sanitizeFilename(project.title)}-brief.pdf`);
}
