namespace FidaTaskManager.Application.DTOs;

public sealed record TaskMatrixRowDto(int TaskMasterId, string TaskMasterName, string TrackingStatus, IReadOnlyList<MatrixProjectCardDto> High, IReadOnlyList<MatrixProjectCardDto> Medium, IReadOnlyList<MatrixProjectCardDto> Low);
