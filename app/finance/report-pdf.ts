import { jsPDF } from "jspdf";
import { autoTable, type UserOptions } from "jspdf-autotable";
import { buildFinanceReport, type CategoryReport, type FinanceReportData } from "./report-model";
import { formatCurrency } from "./currency";

const left = 16;
const right = 194;
const width = right - left;
const bottom = 270;
const palette = { ink: "#20252B", muted: "#626B75", line: "#E1E5E9", orange: "#E76912", surface: "#F4F6F8" };
const positive = { text: "#15734A", fill: "#E9F7EF" };
const negative = { text: "#AD2831", fill: "#FDEDEF" };
const neutral = { text: "#53606C", fill: "#EEF1F4" };

function money(cents: number | null) {
  return cents === null ? "Não definido" : formatCurrency(cents).replace(/\u00a0/g, " ");
}

function date(value: string) {
  return value.split("-").reverse().join("/");
}

function resultText(balance: number | null) {
  if (balance === null) return "Sem limite definido";
  const status = balance > 0 ? "Economizou" : balance < 0 ? "Ultrapassou" : "Dentro do limite";
  return status + " " + money(balance);
}

function resultColors(balance: number | null) {
  return balance === null || balance === 0 ? neutral : balance > 0 ? positive : negative;
}

type PdfWithTable = jsPDF & { lastAutoTable?: { finalY: number } };

export function createFinanceReportPDF(input: FinanceReportData) {
  const report = buildFinanceReport(input);
  const pdf: PdfWithTable = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
  pdf.setProperties({ title: "Organize - Relatório financeiro por categoria", author: "Organize" });

  function text(
    value: string, x: number, y: number, size: number, color = palette.ink,
    style: "normal" | "bold" = "normal", align: "left" | "right" | "center" = "left",
    maxWidth?: number,
  ) {
    pdf.setFont("helvetica", style);
    pdf.setFontSize(size);
    pdf.setTextColor(color);
    if (maxWidth) {
      const actualWidth = pdf.getTextWidth(value);
      if (actualWidth > maxWidth) pdf.setFontSize(size * maxWidth / actualWidth);
    }
    pdf.text(value, x, y, { align });
  }

  function header(title: string, compact = false) {
    const period = report.endedAt ? "Ciclo encerrado em " + date(report.endedAt) + (report.renewedAt ? " (desde " + date(report.renewedAt) + ")" : "") : "Ciclo atual" + (report.renewedAt ? " desde " + date(report.renewedAt) : "");
    const exportedAt = "Exportado em " + date(report.issuedAt);
    if (compact) {
      text("Organize", left, 14, 9, palette.orange, "bold");
      text(exportedAt, left + 20, 14, 8.4, palette.muted);
      text(title, right, 14, 10, palette.ink, "bold", "right");
      pdf.setDrawColor(palette.line);
      pdf.line(left, 19, right, 19);
      return;
    }
    pdf.setFillColor(palette.orange);
    pdf.roundedRect(left, 14, 12, 12, 3, 3, "F");
    text("OR", left + 6, 21.8, 10, "#FFFFFF", "bold", "center");
    text("Organize", left + 16, 19, 13, palette.ink, "bold");
    text(exportedAt, right, 19, 9, palette.muted, "normal", "right");
    text("Finanças pessoais", left + 16, 24, 8.4, palette.muted);
    text(title, left, 38, 22, palette.ink, "bold", "left", width);
    text(period, left, 45.3, 10, palette.muted, "normal", "left", width);
    pdf.setDrawColor(palette.line);
    pdf.setLineWidth(.3);
    pdf.line(left, 50, right, 50);
  }

  function continuation(title: string) {
    pdf.addPage();
    header(title, true);
    return 26;
  }

  function categoryHeading(category: CategoryReport, y: number, continued = false) {
    const label = category.name + (continued ? " (continuação)" : "");
    pdf.setFillColor(/^#[0-9a-f]{6}$/i.test(category.color) ? category.color : palette.orange);
    pdf.circle(left + 2, y + 1.5, 2, "F");
    text(label, left + 7, y + 3, 15, palette.ink, "bold", "left", 140);
    const count = category.expenses.length;
    text(count + (count === 1 ? " gasto" : " gastos"), right, y + 3, 9, palette.muted, "normal", "right");
  }

  const tableStyle: UserOptions = {
    margin: { left, right: 210 - right, top: 33, bottom: 27 },
    tableWidth: width,
    theme: "plain",
    rowPageBreak: "avoid",
    styles: {
      font: "helvetica", fontSize: 9.5, textColor: palette.ink,
      cellPadding: { top: 2.3, right: 3, bottom: 2.3, left: 3 },
      lineColor: palette.line, lineWidth: .12, valign: "middle", overflow: "linebreak",
    },
    headStyles: { fillColor: "#F0F2F5", textColor: "#3D4751", fontStyle: "bold", lineWidth: 0 },
    alternateRowStyles: { fillColor: "#FCFCFD" },
  };

  function finalY() {
    if (!pdf.lastAutoTable) throw new Error("Tabela indisponível.");
    return pdf.lastAutoTable.finalY;
  }

  function summaryStrip(y: number, subtotal: number, limit: number | null, balance: number | null, total = false) {
    const height = total ? 24 : 15;
    const colors = resultColors(balance);
    const labelY = y + (total ? 7 : 5);
    const valueY = y + (total ? 17 : 11.3);
    pdf.setFillColor(palette.surface);
    pdf.roundedRect(left, y, width, height, 2, 2, "F");
    pdf.setFillColor(colors.fill);
    pdf.roundedRect(left + 113, y, 65, height, 2, 2, "F");
    const first = total ? ["LIMITE TOTAL", money(limit)] : ["SUBTOTAL", money(subtotal)];
    const second = total ? ["TOTAL GASTO", money(subtotal)] : ["LIMITE DA CATEGORIA", money(limit)];
    text(first[0], left + 4, labelY, 8.5, palette.muted, "bold");
    text(first[1], left + 4, valueY, total ? 16 : 12, palette.ink, "bold", "left", 49);
    text(second[0], left + 59, labelY, 8, palette.muted, "bold");
    text(second[1], left + 59, valueY, total ? 16 : 12, palette.ink, "bold", "left", 49);
    text(total ? "RESULTADO GERAL" : "RESULTADO", left + 117, labelY, 8, colors.text, "bold");
    text(resultText(balance), left + 117, valueY, total ? 11.4 : 11, colors.text, "bold", "left", 57);
  }

  const categoryTitle = "Relatório financeiro por categoria";
  header(categoryTitle);
  let y = 57;
  if (report.reports.length === 0) {
    text("Nenhuma categoria ou gasto registrado no ciclo.", left, y + 6, 11, palette.muted);
  }

  for (const category of report.reports) {
    if (y + 50 > bottom) y = continuation(categoryTitle);
    categoryHeading(category, y);
    autoTable(pdf, {
      ...tableStyle,
      startY: y + 8,
      margin: { left, right: 210 - right, top: 33, bottom: 45 },
      head: [["Nome do gasto", "Valor do gasto", "Data do gasto"]],
      body: category.expenses.length ? category.expenses.map(expense => [
        expense.name, money(expense.amountCents), date(expense.date),
      ]) : [["Nenhum gasto registrado", money(0), "-"]],
      columnStyles: { 0: { cellWidth: 98 }, 1: { cellWidth: 42, halign: "right" }, 2: { cellWidth: 38, halign: "right" } },
      didParseCell: ({ section, column, cell }) => { if (section === "head" && column.index > 0) cell.styles.halign = "right"; },
      willDrawPage: ({ pageNumber }) => {
        if (pageNumber > 1) {
          header(categoryTitle, true);
          categoryHeading(category, 24, true);
        }
      },
    });
    let summaryY = finalY() + 3;
    if (summaryY + 15 > bottom) {
      y = continuation(categoryTitle);
      categoryHeading(category, y, true);
      summaryY = y + 9;
    }
    summaryStrip(summaryY, category.spent, category.limit, category.balance);
    y = summaryY + 23;
  }

  const summaryTitle = "Resumo consolidado";
  pdf.addPage();
  header(summaryTitle);
  text("Resultado por categoria", left, 59, 15, palette.ink, "bold");
  autoTable(pdf, {
    ...tableStyle,
    startY: 64,
    head: [["Categoria", "Limite", "Total gasto", "Resultado"]],
    body: report.reports.length ? report.reports.map(category => [
      category.name, money(category.limit), money(category.spent), resultText(category.balance),
    ]) : [["Nenhuma categoria", "-", money(0), "-"]],
    styles: { ...tableStyle.styles, fontSize: 10, cellPadding: { top: 4, right: 3, bottom: 4, left: 3 } },
    columnStyles: {
      0: { cellWidth: 44, fontStyle: "bold" }, 1: { cellWidth: 37, halign: "right" },
      2: { cellWidth: 37, halign: "right" }, 3: { cellWidth: 60, halign: "right" },
    },
    didParseCell: ({ section, column, cell, row }) => {
      if (section === "head" && column.index > 0) cell.styles.halign = "right";
      if (section === "body" && column.index === 3 && report.reports[row.index]) {
        cell.styles.fontStyle = "bold";
        cell.styles.textColor = resultColors(report.reports[row.index].balance).text;
      }
    },
    willDrawPage: ({ pageNumber }) => {
      if (pageNumber > 1) {
        header(summaryTitle, true);
        text("Resultado por categoria (continuação)", left, 27, 12, palette.ink, "bold");
      }
    },
  });

  let totalY = finalY() + 14;
  if (totalY + 65 > bottom) totalY = continuation(summaryTitle);
  text("Total do período", left, totalY, 15, palette.ink, "bold");
  const cardY = totalY + 6;
  summaryStrip(cardY, report.totalSpent, report.totalLimit, report.totalBalance, true);
  text(
    "Limite total - total gasto = " + money(report.totalBalance),
    left, cardY + 30, 9.5, palette.muted,
  );
  text("Limite total corresponde ao saldo-base do ciclo; todos os gastos ativos estão incluídos.", left, cardY + 36, 8.4, palette.muted, "normal", "left", width);

  let excessY = cardY + 50;
  if (excessY + 34 > bottom) excessY = continuation(summaryTitle);
  function excessHeading(at: number, continued = false) {
    pdf.setFillColor(negative.text);
    pdf.circle(left + 2, at - 1, 2, "F");
    text("Categorias que ultrapassaram o limite" + (continued ? " (continuação)" : ""), left + 7, at, 15, palette.ink, "bold", "left", width - 7);
  }
  excessHeading(excessY);
  text(report.exceeded.length + " de " + report.reports.length + " categorias", right, excessY + 5, 9, palette.muted, "normal", "right");
  if (report.exceeded.length) {
    autoTable(pdf, {
      ...tableStyle,
      startY: excessY + 10,
      head: [["Categoria", "Limite", "Total gasto", "Valor excedido"]],
      body: report.exceeded.map(category => [category.name, money(category.limit), money(category.spent), money(category.balance)]),
      styles: { ...tableStyle.styles, fontSize: 10, cellPadding: { top: 4, right: 3, bottom: 4, left: 3 } },
      headStyles: { fillColor: negative.fill, textColor: negative.text, fontStyle: "bold", lineWidth: 0 },
      columnStyles: {
        0: { cellWidth: 50, fontStyle: "bold" }, 1: { cellWidth: 41, halign: "right" },
        2: { cellWidth: 41, halign: "right" }, 3: { cellWidth: 46, halign: "right", fontStyle: "bold", textColor: negative.text },
      },
      didParseCell: ({ section, column, cell }) => { if (section === "head" && column.index > 0) cell.styles.halign = "right"; },
      willDrawPage: ({ pageNumber }) => {
        if (pageNumber > 1) {
          header(summaryTitle, true);
          excessHeading(27, true);
        }
      },
    });
    let endY = finalY() + 8;
    if (endY > bottom) {
      endY = continuation(summaryTitle);
      excessHeading(endY, true);
      endY += 9;
    }
    text("Total excedido nas categorias acima do limite", left + 3, endY, 9.5, palette.muted);
    text(money(report.totalExceeded), right - 3, endY, 12, negative.text, "bold", "right", 50);
  } else {
    text("Nenhuma categoria com limite definido foi ultrapassada.", left, excessY + 12, 10, palette.muted);
  }

  const pages = pdf.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    pdf.setPage(page);
    pdf.setDrawColor(palette.line);
    pdf.line(left, 278, right, 278);
    text("Resultado = limite da categoria - subtotal dos gastos.", left, 283, 8.3, palette.muted);
    text(page + " / " + pages, right, 283, 8.3, palette.muted, "normal", "right");
  }
  return pdf;
}
