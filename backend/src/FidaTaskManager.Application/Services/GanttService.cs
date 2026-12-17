using FidaTaskManager.Application.DTOs;
using FidaTaskManager.Domain.Exceptions;
using FidaTaskManager.Domain.Interfaces;

namespace FidaTaskManager.Application.Services;

public sealed class GanttService : IGanttService
{
    private readonly IProjectRepository _projects;
    private readonly ISubTaskRepository _subTasks;

    public GanttService(IProjectRepository projects, ISubTaskRepository subTasks)
    {
        _projects = projects;
        _subTasks = subTasks;
    }

    public async Task<GanttChartDto> BuildGanttWithCriticalPathAsync(int taskId, CancellationToken ct = default)
    {
        var project = await _projects.GetByIdAsync(taskId, ct) ?? throw new NotFoundException("Project", taskId);
        var items = await _subTasks.GetByTaskIdAsync(taskId, ct);
        var deps = await _subTasks.GetDependenciesByTaskIdAsync(taskId, ct);

        var depMap = items.ToDictionary(s => s.SubTaskId, _ => new List<int>());
        var succMap = items.ToDictionary(s => s.SubTaskId, _ => new List<int>());

        foreach (var d in deps)
        {
            if (depMap.ContainsKey(d.SubTaskId) && depMap.ContainsKey(d.DependsOnSubTaskId))
            {
                depMap[d.SubTaskId].Add(d.DependsOnSubTaskId);
                succMap[d.DependsOnSubTaskId].Add(d.SubTaskId);
            }
        }

        var durations = items.ToDictionary(s => s.SubTaskId, s => Math.Max(1, (int)Math.Ceiling((s.EndDate - s.StartDate).TotalDays)));
        var es = items.ToDictionary(s => s.SubTaskId, _ => 0);
        var ef = items.ToDictionary(s => s.SubTaskId, s => durations[s.SubTaskId]);

        for (var pass = 0; pass < items.Count; pass++)
        {
            foreach (var st in items)
            {
                var maxPredEf = depMap[st.SubTaskId].Count == 0 ? 0 : depMap[st.SubTaskId].Max(p => ef[p]);
                es[st.SubTaskId] = maxPredEf;
                ef[st.SubTaskId] = maxPredEf + durations[st.SubTaskId];
            }
        }

        var projectDuration = ef.Count == 0 ? 0 : ef.Values.Max();
        var lf = items.ToDictionary(s => s.SubTaskId, _ => projectDuration);
        var ls = items.ToDictionary(s => s.SubTaskId, s => projectDuration - durations[s.SubTaskId]);

        for (var pass = 0; pass < items.Count; pass++)
        {
            foreach (var st in items)
            {
                var minSuccLs = succMap[st.SubTaskId].Count == 0 ? projectDuration : succMap[st.SubTaskId].Min(s => ls[s]);
                lf[st.SubTaskId] = minSuccLs;
                ls[st.SubTaskId] = minSuccLs - durations[st.SubTaskId];
            }
        }

        var nodes = items.Select(st =>
        {
            var slack = ls[st.SubTaskId] - es[st.SubTaskId];
            return new GanttNodeDto(
                st.SubTaskId, st.ParentSubTaskId, st.SubTaskName,
                st.StartDate, st.EndDate, st.ActualStartDate, st.ActualEndDate,
                st.CompletionPercentage, st.WeightageValue, durations[st.SubTaskId],
                es[st.SubTaskId], ef[st.SubTaskId], ls[st.SubTaskId], lf[st.SubTaskId],
                slack, slack == 0, depMap[st.SubTaskId]);
        }).ToList();

        return new GanttChartDto(project.TaskId, project.TaskName, project.StartDate, project.EndDate, projectDuration, nodes);
    }
}
