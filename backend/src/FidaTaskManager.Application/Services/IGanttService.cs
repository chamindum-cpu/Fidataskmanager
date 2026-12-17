using FidaTaskManager.Application.DTOs;

namespace FidaTaskManager.Application.Services;

public interface IGanttService
{
    Task<GanttChartDto> BuildGanttWithCriticalPathAsync(int taskId, CancellationToken ct = default);
}
