-- ============================================================================
-- Tenant DB — SubTasks, Assignees & Dependencies Stored Procedures
-- Optimized: List views omit RichDescription blobs; bulk assignee/dependency replace in 1 roundtrip.
-- ============================================================================

IF OBJECT_ID('dbo.usp_FidaTM_SubTask_GetByTaskId', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_SubTask_GetByTaskId;
GO
CREATE PROCEDURE dbo.usp_FidaTM_SubTask_GetByTaskId
    @TaskId INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT st.SubTaskId, st.TaskId, t.TaskName, st.ParentSubTaskId, st.SubTaskName,
           COALESCE(st.PriorityId, 2) AS PriorityId, p.PriorityName,
           st.DeveloperPriorityLevel AS DeveloperPriorityId,
           COALESCE(st.StatusId, 1) AS StatusId, s.StatusName, st.UnitId,
           COALESCE(st.IsBudgeted, CAST(0 AS BIT)) AS IsBudgeted,
           st.BudgetValue, st.AchievedValue,
           COALESCE(st.WeightageValue, 1) AS WeightageValue,
           COALESCE(st.CompletionPercentage, 0) AS CompletionPercentage,
           COALESCE(st.IsComplete, CAST(0 AS BIT)) AS IsComplete,
           COALESCE(st.StartDate, GETUTCDATE()) AS StartDate,
           COALESCE(st.EndDate, GETUTCDATE()) AS EndDate,
           st.ActualStartDate, st.ActualEndDate,
           LEFT(COALESCE(st.Description, ''), 300) AS Description,
           st.ImageUrl
    FROM dbo.SubTask_v2 st WITH (NOLOCK)
    INNER JOIN dbo.Task_v2 t WITH (NOLOCK) ON t.TaskId = st.TaskId
    LEFT JOIN dbo.Priority p WITH (NOLOCK) ON p.PriorityId = st.PriorityId
    LEFT JOIN dbo.Status s WITH (NOLOCK) ON s.StatusId = st.StatusId
    WHERE st.TaskId = @TaskId
    ORDER BY st.SubTaskId;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_SubTask_GetByAssignee', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_SubTask_GetByAssignee;
GO
CREATE PROCEDURE dbo.usp_FidaTM_SubTask_GetByAssignee
    @UserId INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT st.SubTaskId, st.TaskId, t.TaskName, st.ParentSubTaskId, st.SubTaskName,
           COALESCE(st.PriorityId, 2) AS PriorityId, p.PriorityName,
           st.DeveloperPriorityLevel AS DeveloperPriorityId,
           COALESCE(st.StatusId, 1) AS StatusId, s.StatusName, st.UnitId,
           COALESCE(st.IsBudgeted, CAST(0 AS BIT)) AS IsBudgeted,
           st.BudgetValue, st.AchievedValue,
           COALESCE(st.WeightageValue, 1) AS WeightageValue,
           COALESCE(st.CompletionPercentage, 0) AS CompletionPercentage,
           COALESCE(st.IsComplete, CAST(0 AS BIT)) AS IsComplete,
           COALESCE(st.StartDate, GETUTCDATE()) AS StartDate,
           COALESCE(st.EndDate, GETUTCDATE()) AS EndDate,
           st.ActualStartDate, st.ActualEndDate
    FROM dbo.SubTask_v2 st WITH (NOLOCK)
    INNER JOIN dbo.SubTask_Assignees sa WITH (NOLOCK) ON sa.SubTaskId = st.SubTaskId
    INNER JOIN dbo.Task_v2 t WITH (NOLOCK) ON t.TaskId = st.TaskId
    LEFT JOIN dbo.Priority p WITH (NOLOCK) ON p.PriorityId = st.PriorityId
    LEFT JOIN dbo.Status s WITH (NOLOCK) ON s.StatusId = st.StatusId
    WHERE sa.UserRegId = @UserId
    ORDER BY st.EndDate ASC;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_SubTask_GetRecentProgress', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_SubTask_GetRecentProgress;
GO
CREATE PROCEDURE dbo.usp_FidaTM_SubTask_GetRecentProgress
    @Page     INT = 1,
    @PageSize INT = 20
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @Offset INT = CASE WHEN @Page < 1 THEN 0 ELSE (@Page - 1) * @PageSize END;
    IF @PageSize < 1 SET @PageSize = 20;
    IF @PageSize > 100 SET @PageSize = 100;

    SELECT st.SubTaskId, st.TaskId, t.TaskName, st.ParentSubTaskId, st.SubTaskName,
           COALESCE(st.PriorityId, 2) AS PriorityId, p.PriorityName,
           COALESCE(st.StatusId, 1) AS StatusId, s.StatusName,
           COALESCE(st.WeightageValue, 1) AS WeightageValue,
           COALESCE(st.CompletionPercentage, 0) AS CompletionPercentage,
           COALESCE(st.IsComplete, CAST(0 AS BIT)) AS IsComplete,
           COALESCE(st.StartDate, GETUTCDATE()) AS StartDate,
           COALESCE(st.EndDate, GETUTCDATE()) AS EndDate,
           st.ActualStartDate, st.ActualEndDate
    FROM dbo.SubTask_v2 st WITH (NOLOCK)
    INNER JOIN dbo.Task_v2 t WITH (NOLOCK) ON t.TaskId = st.TaskId
    LEFT JOIN dbo.Priority p WITH (NOLOCK) ON p.PriorityId = st.PriorityId
    LEFT JOIN dbo.Status s WITH (NOLOCK) ON s.StatusId = st.StatusId
    ORDER BY st.SubTaskId DESC
    OFFSET @Offset ROWS FETCH NEXT @PageSize ROWS ONLY;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_SubTask_GetById', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_SubTask_GetById;
GO
CREATE PROCEDURE dbo.usp_FidaTM_SubTask_GetById
    @SubTaskId INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT st.SubTaskId, st.TaskId, t.TaskName, st.ParentSubTaskId, st.SubTaskName,
           COALESCE(st.PriorityId, 2) AS PriorityId, p.PriorityName,
           st.DeveloperPriorityLevel AS DeveloperPriorityId,
           COALESCE(st.StatusId, 1) AS StatusId, s.StatusName, st.UnitId,
           COALESCE(st.IsBudgeted, CAST(0 AS BIT)) AS IsBudgeted,
           st.BudgetValue, st.AchievedValue,
           COALESCE(st.WeightageValue, 1) AS WeightageValue,
           COALESCE(st.CompletionPercentage, 0) AS CompletionPercentage,
           COALESCE(st.IsComplete, CAST(0 AS BIT)) AS IsComplete,
           COALESCE(st.StartDate, GETUTCDATE()) AS StartDate,
           COALESCE(st.EndDate, GETUTCDATE()) AS EndDate,
           st.ActualStartDate, st.ActualEndDate,
           st.Description, st.RichDescription, st.ImageUrl
    FROM dbo.SubTask_v2 st WITH (NOLOCK)
    INNER JOIN dbo.Task_v2 t WITH (NOLOCK) ON t.TaskId = st.TaskId
    LEFT JOIN dbo.Priority p WITH (NOLOCK) ON p.PriorityId = st.PriorityId
    LEFT JOIN dbo.Status s WITH (NOLOCK) ON s.StatusId = st.StatusId
    WHERE st.SubTaskId = @SubTaskId;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_SubTask_Create', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_SubTask_Create;
GO
CREATE PROCEDURE dbo.usp_FidaTM_SubTask_Create
    @TaskId               INT,
    @ParentSubTaskId      INT = NULL,
    @SubTaskName          NVARCHAR(300),
    @PriorityId           INT = 2,
    @DeveloperPriorityId  INT = NULL,
    @StatusId             INT = 1,
    @UnitId               INT = NULL,
    @IsBudgeted           BIT = 0,
    @BudgetValue          DECIMAL(18,2) = NULL,
    @AchievedValue        DECIMAL(18,2) = NULL,
    @WeightageValue       DECIMAL(9,2) = 1,
    @CompletionPercentage INT = 0,
    @IsComplete           BIT = 0,
    @StartDate            DATETIME,
    @EndDate              DATETIME,
    @ActualStartDate      DATETIME = NULL,
    @ActualEndDate        DATETIME = NULL,
    @Description          NVARCHAR(MAX) = NULL,
    @RichDescription      NVARCHAR(MAX) = NULL,
    @ImageUrl             NVARCHAR(500) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO dbo.SubTask_v2
        (TaskId, ParentSubTaskId, SubTaskName, PriorityId, DeveloperPriorityLevel, StatusId, UnitId,
         IsBudgeted, BudgetValue, AchievedValue, WeightageValue, CompletionPercentage, IsComplete,
         StartDate, EndDate, ActualStartDate, ActualEndDate, Description, RichDescription, ImageUrl, CreatedDateTime)
    OUTPUT INSERTED.SubTaskId
    VALUES
        (@TaskId, @ParentSubTaskId, @SubTaskName, @PriorityId, @DeveloperPriorityId, @StatusId, @UnitId,
         @IsBudgeted, @BudgetValue, @AchievedValue, @WeightageValue, @CompletionPercentage, @IsComplete,
         @StartDate, @EndDate, @ActualStartDate, @ActualEndDate, @Description, @RichDescription, @ImageUrl, GETUTCDATE());
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_SubTask_Update', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_SubTask_Update;
GO
CREATE PROCEDURE dbo.usp_FidaTM_SubTask_Update
    @SubTaskId            INT,
    @SubTaskName          NVARCHAR(300),
    @PriorityId           INT,
    @DeveloperPriorityId  INT = NULL,
    @StatusId             INT,
    @UnitId               INT = NULL,
    @IsBudgeted           BIT,
    @BudgetValue          DECIMAL(18,2) = NULL,
    @AchievedValue        DECIMAL(18,2) = NULL,
    @WeightageValue       DECIMAL(9,2),
    @CompletionPercentage INT,
    @IsComplete           BIT,
    @StartDate            DATETIME,
    @EndDate              DATETIME,
    @ActualStartDate      DATETIME = NULL,
    @ActualEndDate        DATETIME = NULL,
    @Description          NVARCHAR(MAX) = NULL,
    @RichDescription      NVARCHAR(MAX) = NULL,
    @ImageUrl             NVARCHAR(500) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE dbo.SubTask_v2
    SET SubTaskName = @SubTaskName, PriorityId = @PriorityId, DeveloperPriorityLevel = @DeveloperPriorityId,
        StatusId = @StatusId, UnitId = @UnitId, IsBudgeted = @IsBudgeted, BudgetValue = @BudgetValue,
        AchievedValue = @AchievedValue, WeightageValue = @WeightageValue,
        CompletionPercentage = @CompletionPercentage, IsComplete = @IsComplete,
        StartDate = @StartDate, EndDate = @EndDate, ActualStartDate = @ActualStartDate,
        ActualEndDate = @ActualEndDate, Description = @Description, RichDescription = @RichDescription,
        ImageUrl = @ImageUrl
    WHERE SubTaskId = @SubTaskId;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_SubTask_UpdateProgress', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_SubTask_UpdateProgress;
GO
CREATE PROCEDURE dbo.usp_FidaTM_SubTask_UpdateProgress
    @SubTaskId   INT,
    @Percentage  INT,
    @IsComplete  BIT,
    @StatusId    INT,
    @ActualStart DATETIME = NULL,
    @ActualEnd   DATETIME = NULL
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE dbo.SubTask_v2
    SET CompletionPercentage = @Percentage,
        IsComplete = @IsComplete,
        StatusId = @StatusId,
        ActualStartDate = COALESCE(@ActualStart, ActualStartDate),
        ActualEndDate = @ActualEnd
    WHERE SubTaskId = @SubTaskId;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_SubTask_UpdateSchedule', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_SubTask_UpdateSchedule;
GO
CREATE PROCEDURE dbo.usp_FidaTM_SubTask_UpdateSchedule
    @SubTaskId       INT,
    @StartDate       DATETIME,
    @EndDate         DATETIME,
    @ActualStartDate DATETIME = NULL,
    @ActualEndDate   DATETIME = NULL
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE dbo.SubTask_v2
    SET StartDate = @StartDate,
        EndDate = @EndDate,
        ActualStartDate = COALESCE(@ActualStartDate, ActualStartDate),
        ActualEndDate = COALESCE(@ActualEndDate, ActualEndDate)
    WHERE SubTaskId = @SubTaskId;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_SubTask_Delete', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_SubTask_Delete;
GO
CREATE PROCEDURE dbo.usp_FidaTM_SubTask_Delete
    @SubTaskId INT
AS
BEGIN
    SET NOCOUNT ON;
    DELETE FROM dbo.SubTaskDependencystorage WHERE SubTaskId = @SubTaskId OR DependencySubTaskId = @SubTaskId;
    DELETE FROM dbo.SubTask_Assignees WHERE SubTaskId = @SubTaskId;
    DELETE FROM dbo.SubTask_v2 WHERE SubTaskId = @SubTaskId;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_SubTask_GetAssignees', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_SubTask_GetAssignees;
GO
CREATE PROCEDURE dbo.usp_FidaTM_SubTask_GetAssignees
    @SubTaskId INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT u.UserRegId AS UserId, u.loginName AS Username,
           COALESCE(u.UserRegName, u.loginName) AS FullName,
           COALESCE(u.Email, '') AS Email, u.ProfilePicture AS AvatarUrl
    FROM dbo.UserReg u WITH (NOLOCK)
    INNER JOIN dbo.SubTask_Assignees sa WITH (NOLOCK) ON sa.UserRegId = u.UserRegId
    WHERE sa.SubTaskId = @SubTaskId
    ORDER BY u.UserRegName;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_SubTask_ReplaceAssignees', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_SubTask_ReplaceAssignees;
GO
CREATE PROCEDURE dbo.usp_FidaTM_SubTask_ReplaceAssignees
    @SubTaskId  INT,
    @UserIdsCsv VARCHAR(MAX) = ''
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @TaskId INT = (SELECT TaskId FROM dbo.SubTask_v2 WHERE SubTaskId = @SubTaskId);
    BEGIN TRAN;
    DELETE FROM dbo.SubTask_Assignees WHERE SubTaskId = @SubTaskId;
    IF LEN(LTRIM(RTRIM(COALESCE(@UserIdsCsv, '')))) > 0
    BEGIN
        INSERT INTO dbo.SubTask_Assignees (SubTaskId, UserRegId, TaskId)
        SELECT DISTINCT @SubTaskId, TRY_CAST(value AS INT), @TaskId
        FROM STRING_SPLIT(@UserIdsCsv, ',')
        WHERE TRY_CAST(value AS INT) IS NOT NULL;
    END;
    COMMIT TRAN;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_SubTask_GetDependenciesByTaskId', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_SubTask_GetDependenciesByTaskId;
GO
CREATE PROCEDURE dbo.usp_FidaTM_SubTask_GetDependenciesByTaskId
    @TaskId INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT d.Id AS DependencyId, d.SubTaskId, d.DependencySubTaskId AS DependsOnSubTaskId
    FROM dbo.SubTaskDependencystorage d WITH (NOLOCK)
    INNER JOIN dbo.SubTask_v2 st WITH (NOLOCK) ON st.SubTaskId = d.SubTaskId
    WHERE st.TaskId = @TaskId;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_SubTask_ReplaceDependencies', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_SubTask_ReplaceDependencies;
GO
CREATE PROCEDURE dbo.usp_FidaTM_SubTask_ReplaceDependencies
    @SubTaskId     INT,
    @DepIdsCsv     VARCHAR(MAX) = ''
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @TaskId INT = (SELECT TaskId FROM dbo.SubTask_v2 WHERE SubTaskId = @SubTaskId);
    BEGIN TRAN;
    DELETE FROM dbo.SubTaskDependencystorage WHERE SubTaskId = @SubTaskId;
    IF LEN(LTRIM(RTRIM(COALESCE(@DepIdsCsv, '')))) > 0
    BEGIN
        INSERT INTO dbo.SubTaskDependencystorage (TaskId, SubTaskId, DependencySubTaskId, CreatedDate, UpdatedDate)
        SELECT DISTINCT @TaskId, @SubTaskId, TRY_CAST(value AS INT), GETUTCDATE(), GETUTCDATE()
        FROM STRING_SPLIT(@DepIdsCsv, ',')
        WHERE TRY_CAST(value AS INT) IS NOT NULL AND TRY_CAST(value AS INT) <> @SubTaskId;
    END;
    COMMIT TRAN;
END;
GO
