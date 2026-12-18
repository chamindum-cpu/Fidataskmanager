-- ============================================================================
-- Tenant DB — Projects (Task_v2) Stored Procedures
-- Optimized: List query omits heavy RichDescription blobs; Summary aggregates in SQL.
-- ============================================================================

IF OBJECT_ID('dbo.usp_FidaTM_Project_GetSummary', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Project_GetSummary;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Project_GetSummary
    @IncludeHidden BIT = 0
AS
BEGIN
    SET NOCOUNT ON;
    SELECT
        SUM(CASE WHEN COALESCE(StatusId, 1) = 1 THEN 1 ELSE 0 END) AS TodoCount,
        SUM(CASE WHEN StatusId = 2 THEN 1 ELSE 0 END)              AS InProgressCount,
        SUM(CASE WHEN StatusId = 3 THEN 1 ELSE 0 END)              AS CompletedCount,
        COUNT(1)                                                    AS TotalProjects
    FROM dbo.Task_v2 WITH (NOLOCK)
    WHERE (@IncludeHidden = 1 OR COALESCE(IsVisible, 1) = 1);
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_Project_GetAll', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Project_GetAll;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Project_GetAll
    @ClientId      INT = NULL,
    @Search        NVARCHAR(200) = NULL,
    @StatusId      INT = NULL,
    @TaskMasterId  INT = NULL,
    @IncludeHidden BIT = 0
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @SearchPattern NVARCHAR(210) = CASE WHEN @Search IS NOT NULL AND LEN(LTRIM(RTRIM(@Search))) > 0
                                                THEN '%' + LTRIM(RTRIM(@Search)) + '%' ELSE NULL END;

    SELECT t.TaskId,
           t.TaskName,
           t.TaskMasterId,
           u.UserRegName AS TaskMasterName,
           t.ClientID AS ClientId,
           c.ClientName,
           COALESCE(t.PriorityId, 2) AS PriorityId,
           p.PriorityName,
           COALESCE(t.StatusId, 1) AS StatusId,
           CASE WHEN s.StatusName = 'Cancle' THEN 'Cancelled' ELSE s.StatusName END AS StatusName,
           COALESCE(t.StartDate, GETUTCDATE()) AS StartDate,
           COALESCE(t.EndDate, GETUTCDATE()) AS EndDate,
           LEFT(COALESCE(t.Description, ''), 300) AS Description,
           COALESCE(t.IsVisible, CAST(1 AS BIT)) AS IsVisible,
           t.CompanyComment,
           COALESCE(t.ProjectSuccessByFida, CAST(0 AS BIT)) AS IsFidaSuccess
    FROM dbo.Task_v2 t WITH (NOLOCK)
    LEFT JOIN dbo.UserReg u WITH (NOLOCK) ON u.UserRegId = t.TaskMasterId
    LEFT JOIN dbo.Clients c WITH (NOLOCK) ON c.ClientID = t.ClientID
    LEFT JOIN dbo.Priority p WITH (NOLOCK) ON p.PriorityId = t.PriorityId
    LEFT JOIN dbo.Status s WITH (NOLOCK) ON s.StatusId = t.StatusId
    WHERE (@IncludeHidden = 1 OR COALESCE(t.IsVisible, 1) = 1)
      AND (@ClientId IS NULL OR t.ClientID = @ClientId)
      AND (@StatusId IS NULL OR t.StatusId = @StatusId)
      AND (@TaskMasterId IS NULL OR t.TaskMasterId = @TaskMasterId)
      AND (@SearchPattern IS NULL OR t.TaskName LIKE @SearchPattern OR u.UserRegName LIKE @SearchPattern OR CAST(t.TaskId AS VARCHAR(20)) = @Search)
    ORDER BY t.TaskId DESC;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_Project_GetById', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Project_GetById;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Project_GetById
    @TaskId INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT t.TaskId,
           t.TaskName,
           t.TaskMasterId,
           u.UserRegName AS TaskMasterName,
           t.ClientID AS ClientId,
           c.ClientName,
           COALESCE(t.PriorityId, 2) AS PriorityId,
           p.PriorityName,
           COALESCE(t.StatusId, 1) AS StatusId,
           CASE WHEN s.StatusName = 'Cancle' THEN 'Cancelled' ELSE s.StatusName END AS StatusName,
           COALESCE(t.StartDate, GETUTCDATE()) AS StartDate,
           COALESCE(t.EndDate, GETUTCDATE()) AS EndDate,
           t.Description,
           t.RichDescription,
           COALESCE(t.IsVisible, CAST(1 AS BIT)) AS IsVisible,
           t.CompanyComment,
           COALESCE(t.ProjectSuccessByFida, CAST(0 AS BIT)) AS IsFidaSuccess
    FROM dbo.Task_v2 t WITH (NOLOCK)
    LEFT JOIN dbo.UserReg u WITH (NOLOCK) ON u.UserRegId = t.TaskMasterId
    LEFT JOIN dbo.Clients c WITH (NOLOCK) ON c.ClientID = t.ClientID
    LEFT JOIN dbo.Priority p WITH (NOLOCK) ON p.PriorityId = t.PriorityId
    LEFT JOIN dbo.Status s WITH (NOLOCK) ON s.StatusId = t.StatusId
    WHERE t.TaskId = @TaskId;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_Project_Create', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Project_Create;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Project_Create
    @TaskName        NVARCHAR(300),
    @TaskMasterId    INT,
    @ClientId        INT = NULL,
    @PriorityId      INT = 2,
    @StatusId        INT = 1,
    @StartDate       DATETIME,
    @EndDate         DATETIME,
    @Description     NVARCHAR(MAX) = NULL,
    @RichDescription NVARCHAR(MAX) = NULL,
    @IsVisible       BIT = 1
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO dbo.Task_v2 (TaskName, TaskMasterId, ClientID, PriorityId, StatusId, StartDate, EndDate, Description, RichDescription, IsVisible)
    OUTPUT INSERTED.TaskId
    VALUES (@TaskName, @TaskMasterId, @ClientId, @PriorityId, @StatusId, @StartDate, @EndDate, @Description, @RichDescription, @IsVisible);
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_Project_Update', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Project_Update;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Project_Update
    @TaskId          INT,
    @TaskName        NVARCHAR(300),
    @TaskMasterId    INT,
    @ClientId        INT = NULL,
    @PriorityId      INT,
    @StatusId        INT,
    @StartDate       DATETIME,
    @EndDate         DATETIME,
    @Description     NVARCHAR(MAX) = NULL,
    @RichDescription NVARCHAR(MAX) = NULL,
    @IsVisible       BIT
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE dbo.Task_v2
    SET TaskName = @TaskName,
        TaskMasterId = @TaskMasterId,
        ClientID = @ClientId,
        PriorityId = @PriorityId,
        StatusId = @StatusId,
        StartDate = @StartDate,
        EndDate = @EndDate,
        Description = @Description,
        RichDescription = @RichDescription,
        IsVisible = @IsVisible
    WHERE TaskId = @TaskId;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_Project_UpdateCompanySignOff', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Project_UpdateCompanySignOff;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Project_UpdateCompanySignOff
    @TaskId        INT,
    @Comment       NVARCHAR(MAX) = NULL,
    @IsFidaSuccess BIT
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE dbo.Task_v2
    SET CompanyComment = @Comment,
        ProjectSuccessByFida = @IsFidaSuccess
    WHERE TaskId = @TaskId;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_Project_SoftDelete', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Project_SoftDelete;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Project_SoftDelete
    @TaskId INT
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE dbo.Task_v2 SET IsVisible = 0 WHERE TaskId = @TaskId;
END;
GO
