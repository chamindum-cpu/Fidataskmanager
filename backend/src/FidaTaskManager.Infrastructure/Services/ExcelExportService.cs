using System.Text;
using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Interfaces;

namespace FidaTaskManager.Infrastructure.Services;

/// <summary>
/// Zero-bloat UTF-8 BOM CSV exporter compatible with Microsoft Excel.
/// Implements IExcelExportService so an XLSX engine (e.g., ClosedXML) can be swapped via DI at any time.
/// </summary>
public sealed class ExcelExportService : IExcelExportService
{
    public byte[] ExportProjectSubTasks(ProjectTask project, IReadOnlyList<SubTask> subTasks)
    {
        var sb = new StringBuilder();
        sb.AppendLine("SubTask ID,Project,SubTask Name,Priority,Status,Weightage,Completion %,Planned Start,Planned End,Actual Start,Actual End");

        foreach (var st in subTasks)
        {
            sb.AppendLine(string.Join(',',
                st.SubTaskId,
                Escape(project.TaskName),
                Escape(st.SubTaskName),
                Escape(st.PriorityName ?? st.PriorityId.ToString()),
                Escape(st.StatusName ?? st.StatusId.ToString()),
                st.WeightageValue,
                st.CompletionPercentage,
                st.StartDate.ToString("yyyy-MM-dd HH:mm"),
                st.EndDate.ToString("yyyy-MM-dd HH:mm"),
                st.ActualStartDate?.ToString("yyyy-MM-dd HH:mm") ?? string.Empty,
                st.ActualEndDate?.ToString("yyyy-MM-dd HH:mm") ?? string.Empty));
        }

        var preamble = Encoding.UTF8.GetPreamble();
        var body = Encoding.UTF8.GetBytes(sb.ToString());
        var result = new byte[preamble.Length + body.Length];
        Buffer.BlockCopy(preamble, 0, result, 0, preamble.Length);
        Buffer.BlockCopy(body, 0, result, preamble.Length, body.Length);
        return result;
    }

    private static string Escape(string? value)
    {
        if (string.IsNullOrEmpty(value)) return string.Empty;
        // Neutralize CSV formula injection (=, +, -, @)
        var safe = value[0] is '=' or '+' or '-' or '@' ? "'" + value : value;
        return $"\"{safe.Replace("\"", "\"\"")}\"";
    }
}
