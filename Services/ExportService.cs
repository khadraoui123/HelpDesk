using ClosedXML.Excel;
using HelpDesk.Models;
using HelpDesk.Models.Enums;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;
using PdfColor = QuestPDF.Infrastructure.Color;

namespace HelpDesk.Services;

public interface IExportService
{
    byte[] ExportComplaintsToExcel(List<Reclamation> complaints);
    byte[] ExportComplaintsToPdf(List<Reclamation> complaints);
}

public class ExportService : IExportService
{
    private static readonly string[] Headers =
    {
        "Code", "Titre", "Créateur", "Technicien", "Statut", "Date"
    };

    private static readonly PdfColor BrandColor = PdfColor.FromHex("#2563EB");
    private static readonly PdfColor LightRowColor = PdfColor.FromHex("#F8FAFC");
    private static readonly PdfColor GridColor = PdfColor.FromHex("#E2E8F0");
    private static readonly PdfColor MutedColor = PdfColor.FromHex("#64748B");

    // ---------- Excel ----------

    public byte[] ExportComplaintsToExcel(List<Reclamation> complaints)
    {
        using var workbook = new XLWorkbook();
        var worksheet = workbook.AddWorksheet("Réclamations");
        var brandXlColor = XLColor.FromArgb(37, 99, 235);
        var lightXlColor = XLColor.FromArgb(248, 250, 252);
        var gridXlColor = XLColor.FromArgb(226, 232, 240);

        var titleRange = worksheet.Range("A1:F1");
        titleRange.Merge();
        worksheet.Cell("A1").Value = "HelpDesk — Rapport des réclamations";
        worksheet.Cell("A1").Style.Font.Bold = true;
        worksheet.Cell("A1").Style.Font.FontSize = 16;
        worksheet.Cell("A1").Style.Font.FontColor = brandXlColor;
        worksheet.Cell("A1").Style.Alignment.Vertical = XLAlignmentVerticalValues.Center;
        worksheet.Row(1).Height = 30;

        var subtitleRange = worksheet.Range("A2:F2");
        subtitleRange.Merge();
        worksheet.Cell("A2").Value =
            $"Généré le {DateTime.Now:dd/MM/yyyy HH:mm} · {complaints.Count} réclamation(s)";
        worksheet.Cell("A2").Style.Font.FontColor = XLColor.FromArgb(100, 116, 139);
        worksheet.Cell("A2").Style.Alignment.Vertical = XLAlignmentVerticalValues.Center;
        worksheet.Row(2).Height = 20;

        const int headerRow = 4;
        const int dataStartRow = 5;

        for (var column = 1; column <= Headers.Length; column++)
        {
            var cell = worksheet.Cell(headerRow, column);
            cell.Value = Headers[column - 1];
            cell.Style.Font.Bold = true;
            cell.Style.Font.FontColor = XLColor.White;
            cell.Style.Fill.BackgroundColor = brandXlColor;
            cell.Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;
            cell.Style.Alignment.Vertical = XLAlignmentVerticalValues.Center;
            cell.Style.Border.BottomBorder = XLBorderStyleValues.Thin;
            cell.Style.Border.BottomBorderColor = brandXlColor;
        }

        worksheet.Row(headerRow).Height = 24;

        var rowIndex = dataStartRow;
        foreach (var complaint in complaints)
        {
            worksheet.Cell(rowIndex, 1).Value = complaint.Code;
            worksheet.Cell(rowIndex, 2).Value = complaint.Titre;
            worksheet.Cell(rowIndex, 3).Value = GetCreator(complaint);
            worksheet.Cell(rowIndex, 4).Value = complaint.Technician?.FullName ?? "Non assigné";
            worksheet.Cell(rowIndex, 5).Value = GetStatusLabel(complaint.Status);
            worksheet.Cell(rowIndex, 6).Value = complaint.CreatedAt;
            worksheet.Cell(rowIndex, 6).Style.DateFormat.Format = "dd/MM/yyyy hh:mm";

            var rowRange = worksheet.Range(rowIndex, 1, rowIndex, Headers.Length);
            if (rowIndex % 2 == 0)
            {
                rowRange.Style.Fill.BackgroundColor = lightXlColor;
            }

            rowRange.Style.Border.BottomBorder = XLBorderStyleValues.Thin;
            rowRange.Style.Border.BottomBorderColor = gridXlColor;
            rowRange.Style.Alignment.Vertical = XLAlignmentVerticalValues.Center;

            rowIndex++;
        }

        worksheet.Columns(1, Headers.Length).AdjustToContents();
        for (var column = 1; column <= Headers.Length; column++)
        {
            var maxWidth = column == 2 ? 60 : 30;
            worksheet.Column(column).Width = Math.Min(Math.Max(worksheet.Column(column).Width, 12), maxWidth);
        }

        worksheet.SheetView.FreezeRows(headerRow);

        using var stream = new MemoryStream();
        workbook.SaveAs(stream);
        return stream.ToArray();
    }

    // ---------- PDF ----------

    public byte[] ExportComplaintsToPdf(List<Reclamation> complaints)
    {
        QuestPDF.Settings.License = LicenseType.Community;

        return Document.Create(container =>
        {
            container.Page(page =>
            {
                page.Size(PageSizes.A4.Landscape());
                page.Margin(1.2f, Unit.Centimetre);
                page.DefaultTextStyle(text => text.FontSize(9).FontFamily("Lato"));

                page.Header().Row(row =>
                {
                    // Company logo placeholder.
                    row.ConstantItem(48)
                        .Height(48)
                        .Background(BrandColor)
                        .CornerRadius(8)
                        .AlignCenter()
                        .AlignMiddle()
                        .Text("HD")
                        .Bold()
                        .FontSize(16)
                        .FontColor(Colors.White);

                    row.ConstantItem(16);

                    row.RelativeItem().Column(column =>
                    {
                        column.Item().Text("HelpDesk").Bold().FontSize(18).FontColor(BrandColor);
                        column.Item().Text("Rapport des réclamations").FontSize(10).FontColor(MutedColor);
                    });

                    row.RelativeItem().AlignRight().Column(column =>
                    {
                        column.Item().Text($"Généré le {DateTime.Now:dd/MM/yyyy HH:mm}")
                            .FontSize(9)
                            .FontColor(MutedColor);
                        column.Item().Text($"{complaints.Count} réclamation(s)")
                            .Bold()
                            .FontSize(10)
                            .FontColor(BrandColor);
                    });
                });

                page.Content().PaddingTop(16).Column(column =>
                {
                    column.Item().Text("Liste des réclamations")
                        .Bold()
                        .FontSize(13)
                        .FontColor(PdfColor.FromHex("#0F172A"));

                    column.Item().PaddingTop(8).Table(table =>
                    {
                        table.ColumnsDefinition(columns =>
                        {
                            columns.RelativeColumn(1.1f); // Code
                            columns.RelativeColumn(2.2f); // Titre
                            columns.RelativeColumn(1.3f); // Créateur
                            columns.RelativeColumn(1.3f); // Technicien
                            columns.RelativeColumn(1.1f); // Statut
                            columns.RelativeColumn(1f);   // Date
                        });

                        table.Header(header =>
                        {
                            header.Cell().Background(BrandColor).Padding(5)
                                .Text("Code").Bold().FontSize(8.5f).FontColor(Colors.White);
                            header.Cell().Background(BrandColor).Padding(5)
                                .Text("Titre").Bold().FontSize(8.5f).FontColor(Colors.White);
                            header.Cell().Background(BrandColor).Padding(5)
                                .Text("Créateur").Bold().FontSize(8.5f).FontColor(Colors.White);
                            header.Cell().Background(BrandColor).Padding(5)
                                .Text("Technicien").Bold().FontSize(8.5f).FontColor(Colors.White);
                            header.Cell().Background(BrandColor).Padding(5)
                                .Text("Statut").Bold().FontSize(8.5f).FontColor(Colors.White);
                            header.Cell().Background(BrandColor).Padding(5)
                                .Text("Date").Bold().FontSize(8.5f).FontColor(Colors.White);
                        });

                        var rowIndex = 0;
                        foreach (var complaint in complaints)
                        {
                            var background = rowIndex % 2 == 0 ? LightRowColor : Colors.White;

                            table.Cell().Background(background).BorderBottom(1).BorderColor(GridColor).Padding(5)
                                .Text(complaint.Code).FontSize(8);
                            table.Cell().Background(background).BorderBottom(1).BorderColor(GridColor).Padding(5)
                                .Text(complaint.Titre).FontSize(8);
                            table.Cell().Background(background).BorderBottom(1).BorderColor(GridColor).Padding(5)
                                .Text(GetCreator(complaint)).FontSize(8);
                            table.Cell().Background(background).BorderBottom(1).BorderColor(GridColor).Padding(5)
                                .Text(complaint.Technician?.FullName ?? "Non assigné").FontSize(8);
                            table.Cell().Background(background).BorderBottom(1).BorderColor(GridColor).Padding(5)
                                .Text(GetStatusLabel(complaint.Status)).FontSize(8);
                            table.Cell().Background(background).BorderBottom(1).BorderColor(GridColor).Padding(5)
                                .Text(complaint.CreatedAt.ToString("dd/MM/yyyy")).FontSize(8);

                            rowIndex++;
                        }

                        if (complaints.Count == 0)
                        {
                            table.Cell().ColumnSpan(6).BorderBottom(1).BorderColor(GridColor).Padding(10)
                                .Text("Aucune réclamation enregistrée.")
                                .FontColor(MutedColor)
                                .Italic();
                        }
                    });
                });

                page.Footer().AlignCenter().Text(text =>
                {
                    text.Span("Page ").FontColor(MutedColor).FontSize(8);
                    text.CurrentPageNumber().FontColor(MutedColor).FontSize(8);
                    text.Span(" sur ").FontColor(MutedColor).FontSize(8);
                    text.TotalPages().FontColor(MutedColor).FontSize(8);
                });
            });
        }).GeneratePdf();
    }

    private static string GetCreator(Reclamation complaint)
    {
        if (!string.IsNullOrWhiteSpace(complaint.User?.FullName))
        {
            return complaint.User.FullName;
        }

        return complaint.User?.UserName ?? "—";
    }

    private static string GetStatusLabel(ReclamationStatus status) => status switch
    {
        ReclamationStatus.PasEncoreTraitee => "Pas encore traitée",
        ReclamationStatus.EnCoursDeTraitement => "En cours de traitement",
        ReclamationStatus.Resolue => "Résolue",
        ReclamationStatus.PasDeSolution => "Pas de solution",
        ReclamationStatus.Approuvee => "Approuvée",
        ReclamationStatus.Desapprouvee => "Désapprouvée",
        ReclamationStatus.Cloturee => "Clôturée",
        _ => status.ToString()
    };
}
