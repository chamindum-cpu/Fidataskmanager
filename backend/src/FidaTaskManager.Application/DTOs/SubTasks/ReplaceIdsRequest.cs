namespace FidaTaskManager.Application.DTOs;

public sealed record ReplaceIdsRequest(IReadOnlyCollection<int> Ids);
