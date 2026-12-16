import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

export type ProfessionalPdfDocument = {
  code: string;
  kind: 'ORÇAMENTO' | 'ORDEM DE SERVIÇO';
  date: string;
  professional: { name?: string; company?: string; specialty?: string; cnpj?: string; registration?: string; phone?: string; city?: string; warranty?: string };
  client: { name: string; document?: string; phone?: string; address?: string };
  items: { name: string; quantity: number; unit: string; price: number }[];
  subtotal: number;
  travel?: number;
  discount?: number;
  discountPercent?: number;
  total: number;
  validity?: string;
  paymentMethod?: string;
  paymentNotes?: string;
  serviceDate?: string;
  observations?: string;
};
const money = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const safeFilePart = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9 -]/g, '').trim().replace(/\s+/g, ' ') || 'Cliente';

export async function gerarPDFProfissional(documento: ProfessionalPdfDocument): Promise<void> {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const margin = 13;
  const right = pageWidth - margin;
  const professionalName = documento.professional.name || documento.professional.company || 'Profissional EletroPro';
  const date = new Date(`${documento.date}T12:00:00`).toLocaleDateString('pt-BR');
  const filename = `${documento.code} - ${safeFilePart(documento.client.name)}.pdf`;

  pdf.setFillColor(15, 23, 42);
  pdf.rect(0, 0, pageWidth, 39, 'F');
  pdf.setFillColor(163, 230, 53);
  pdf.rect(0, 0, 4, 39, 'F');
  pdf.setTextColor(190, 242, 100);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(19);
  pdf.text('ELETROPRO', margin, 13);
  pdf.setTextColor(255, 255, 255);
  pdf.setFontSize(10);
  pdf.text(professionalName, margin, 20);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(7.5);
  const proLines = [documento.professional.specialty, documento.professional.cnpj && `CNPJ/MEI: ${documento.professional.cnpj}`, documento.professional.registration && `CFT/CREA: ${documento.professional.registration}`, documento.professional.phone, documento.professional.city].filter(Boolean).join('  ·  ');
  pdf.text(pdf.splitTextToSize(proLines || 'Serviços elétricos e automação', 128), margin, 26);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(10);
  pdf.text(documento.kind, right, 15, { align: 'right' });
  pdf.setFontSize(9);
  pdf.setTextColor(190, 242, 100);
  pdf.text(documento.code, right, 23, { align: 'right' });
  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8);
  pdf.text(date, right, 30, { align: 'right' });

  pdf.setTextColor(15, 23, 42);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9);
  pdf.text('DADOS DO CLIENTE', margin, 47);
  pdf.setDrawColor(203, 213, 225);
  pdf.line(margin, 49, right, 49);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9);
  pdf.text(documento.client.name, margin, 55);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8);
  const contact = [documento.client.document && `CPF/CNPJ: ${documento.client.document}`, documento.client.phone && `Telefone: ${documento.client.phone}`].filter(Boolean).join('   ·   ');
  pdf.text(pdf.splitTextToSize(contact || ' ', pageWidth - margin * 2), margin, 61);
  pdf.text(pdf.splitTextToSize(documento.client.address || ' ', pageWidth - margin * 2), margin, 67);

  if (documento.observations?.trim()) {
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(7.5);
    pdf.text('OBSERVAÇÕES', margin, 72);
    pdf.setFont('helvetica', 'normal');
    pdf.text(pdf.splitTextToSize(documento.observations, pageWidth - margin * 2), margin, 76);
  }
  const count = documento.items.length;
  const tableFont = Math.max(3, Math.min(8, 8 - Math.max(0, count - 12) * 0.12));
  autoTable(pdf, {
    startY: documento.observations?.trim() ? 83 : 73,
    margin: { left: margin, right: margin, bottom: 92 },
    head: [['Descrição', 'Qtd/Unid.', 'Unitário', 'Subtotal']],
    body: documento.items.length ? documento.items.map(item => [`${item.name}`, `${item.quantity} ${item.unit}`, money(item.price), money(item.price * item.quantity)]) : [['Serviços e materiais conforme descrição', '1 serviço', money(documento.subtotal), money(documento.subtotal)]],
    theme: 'grid',
    styles: { font: 'helvetica', fontSize: tableFont, cellPadding: Math.max(0.05, 1.1 - count * 0.015), lineColor: [226, 232, 240], lineWidth: 0.15, textColor: [51, 65, 85], overflow: 'linebreak', minCellHeight: Math.max(1.05, 4.5 - count * 0.05) },
    headStyles: { fillColor: [30, 41, 59], textColor: [190, 242, 100], fontStyle: 'bold' },
    columnStyles: { 0: { cellWidth: 91 }, 1: { cellWidth: 25, halign: 'center' }, 2: { cellWidth: 28, halign: 'right' }, 3: { cellWidth: 30, halign: 'right' } },
    rowPageBreak: 'avoid',
  });
  const tableBottom = (pdf as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 80;
  const summaryY = Math.min(Math.max(tableBottom + 6, 110), 212);
  const summaryX = right - 75;
  pdf.setFillColor(248, 250, 252);
  pdf.roundedRect(summaryX - 3, summaryY - 5, 78, 36, 2, 2, 'F');
  pdf.setFont('helvetica', 'normal');
  pdf.setTextColor(71, 85, 105);
  pdf.setFontSize(8);
  pdf.text('Subtotal', summaryX, summaryY);
  pdf.text(money(documento.subtotal), right - 2, summaryY, { align: 'right' });
  pdf.text('Deslocamento', summaryX, summaryY + 6);
  pdf.text(money(documento.travel || 0), right - 2, summaryY + 6, { align: 'right' });
  const discountDetail = documento.discountPercent ? ` (${documento.discountPercent}%)` : '';
  pdf.text(`Desconto${discountDetail}`, summaryX, summaryY + 12);
  pdf.text(`- ${money(documento.discount || 0)}`, right - 2, summaryY + 12, { align: 'right' });
  pdf.setDrawColor(203, 213, 225);
  pdf.line(summaryX, summaryY + 15, right - 2, summaryY + 15);
  pdf.setTextColor(22, 101, 52);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(12);
  pdf.text('VALOR TOTAL', summaryX, summaryY + 23);
  pdf.text(money(documento.total), right - 2, summaryY + 23, { align: 'right' });

  const footerY = 246;
  pdf.setDrawColor(203, 213, 225);
  pdf.line(margin, footerY, right, footerY);
  pdf.setTextColor(51, 65, 85);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8);
  const terms = [documento.serviceDate && `Serviço previsto: ${new Date(`${documento.serviceDate}T12:00:00`).toLocaleDateString('pt-BR')}`, documento.validity && `Validade: ${documento.validity}`, `Pagamento: ${documento.paymentMethod || 'A combinar'}${documento.paymentNotes ? ` (${documento.paymentNotes})` : ''}`].filter(Boolean).join('   ·   ');
  pdf.text(terms || 'Pagamento: A combinar', margin, footerY + 7);
  pdf.setFontSize(7.5);
  pdf.text(pdf.splitTextToSize(`Garantia: ${documento.professional.warranty || 'Conforme garantia legal aplicável.'}`, pageWidth - margin * 2), margin, footerY + 13);
  const signY = 273;
  pdf.setDrawColor(100, 116, 139);
  pdf.line(margin + 5, signY, margin + 70, signY);
  pdf.line(right - 70, signY, right - 5, signY);
  pdf.setTextColor(71, 85, 105);
  pdf.setFontSize(7);
  pdf.text(`Técnico · ${professionalName}`, margin + 37.5, signY + 5, { align: 'center' });
  pdf.text(`Cliente · ${documento.client.name}`, right - 37.5, signY + 5, { align: 'center' });

  const blob = pdf.output('blob');
  if (!Capacitor.isNativePlatform()) {
    pdf.save(filename);
    return;
  }
  const base64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
    reader.onerror = () => reject(reader.error || new Error('Não foi possível preparar o PDF.'));
    reader.readAsDataURL(blob);
  });
  const saved = await Filesystem.writeFile({ path: filename, data: base64, directory: Directory.Cache, recursive: true });
  await Share.share({ title: filename.replace(/\.pdf$/i, ''), text: `${documento.kind} ${documento.code} · ${documento.client.name}`, files: [saved.uri], dialogTitle: 'Compartilhar PDF' });
}

export function createLocalPdf(title:string,lines:string[],filename:string){const pdf=new jsPDF();pdf.setFont('helvetica','bold');pdf.setFontSize(18);pdf.text('EletroPro',20,20);pdf.setFont('helvetica','normal');pdf.setFontSize(14);pdf.text(title,20,32);pdf.setFontSize(10);let y=46;for(const line of lines){const wrapped=pdf.splitTextToSize(line,170);if(y+wrapped.length*6>275){pdf.addPage();y=20}pdf.text(wrapped,20,y);y+=wrapped.length*6+3}pdf.save(filename)}
