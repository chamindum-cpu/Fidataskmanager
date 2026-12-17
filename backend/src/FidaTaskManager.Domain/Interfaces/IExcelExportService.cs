using FidaTaskManager.Domain.Entities;

namespace FidaTaskManager.Domain.Interfaces;

public interface IExcelExportService
{
    byte[] ExportProjectSubTasks(ProjectTask project, IReadOnlyList<SubTask> subTasks);
}
