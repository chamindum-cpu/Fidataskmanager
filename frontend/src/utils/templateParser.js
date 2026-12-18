export const parseTemplateTasks = (structureJson) => {
  try {
    const parsed = JSON.parse(structureJson || '[]');
    const rawList = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.subtasks)
        ? parsed.subtasks
        : Array.isArray(parsed?.subTasks)
          ? parsed.subTasks
          : Array.isArray(parsed?.tasks)
            ? parsed.tasks
            : [];

    return rawList.map((item, idx) => {
      const start = item.StartDate || item.startDate ? new Date(item.StartDate || item.startDate) : null;
      const end = item.EndDate || item.endDate ? new Date(item.EndDate || item.endDate) : null;
      const computedDays =
        start && end && !Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime())
          ? Math.max(1, Math.round((end.getTime() - start.getTime()) / 86_400_000))
          : Number(item.durationDays || 3);

      return {
        ...item,
        subTaskId: item.SubTaskId ?? item.subTaskId ?? -(idx + 1),
        parentSubTaskId: item.ParentSubTaskId ?? item.parentSubTaskId ?? null,
        subTaskName: item.subTaskName || item.SubTaskName || item.name || item.title || '',
        description: item.description ?? item.Description ?? '',
        priorityId: Number(item.priorityId ?? item.PriorityId ?? 2),
        weightageValue: Number(item.weightageValue ?? item.WeightageValue ?? 1) || 1,
        durationDays: computedDays,
      };
    });
  } catch {
    return [];
  }
};

export const serializeTemplateStructure = (existingStructureJson, tasks) => {
  try {
    const parsed = JSON.parse(existingStructureJson || '[]');
    if (parsed && !Array.isArray(parsed) && typeof parsed === 'object') {
      return JSON.stringify({ ...parsed, subtasks: tasks });
    }
  } catch {
    // fallback to array
  }
  return JSON.stringify(tasks);
};
