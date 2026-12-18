-- ============================================================================
-- Tenant DB — User Active/Inactive Status, Project Hierarchy & Full Project RBAC
-- 100% NON-DESTRUCTIVE: Zero modifications to any existing dbo.* table.
-- Compatible with SQL Server 2016 RTM (13.00.1601).
-- ============================================================================

-- 1. User Active / Inactive Status (without altering dbo.UserReg)
IF OBJECT_ID('sec.UserStatus', 'U') IS NULL
BEGIN
    CREATE TABLE sec.UserStatus (
        UserId    INT          PRIMARY KEY,
        IsActive  BIT          NOT NULL DEFAULT 1,
        UpdatedBy INT          NULL,
        UpdatedAt DATETIME2(3) NOT NULL DEFAULT SYSUTCDATETIME()
    );
END;
GO

-- 2. Project Hierarchy & Per-Project Gantt Management Rights
IF OBJECT_ID('pm.ProjectHierarchy', 'U') IS NULL
BEGIN
    CREATE TABLE pm.ProjectHierarchy (
        HierarchyId    INT IDENTITY(1,1) PRIMARY KEY,
        TaskId         INT           NOT NULL,
        UserId         INT           NOT NULL,
        HierarchyLevel INT           NOT NULL DEFAULT 3, -- 1=Project Owner, 2=Team Lead, 3=Member, 4=Viewer
        RoleTitle      NVARCHAR(80)  NOT NULL DEFAULT 'Team Member',
        CanManageGantt BIT           NOT NULL DEFAULT 0,
        AssignedBy     INT           NULL,
        AssignedAt     DATETIME2(3)  NOT NULL DEFAULT SYSUTCDATETIME()
    );
    CREATE UNIQUE INDEX UX_pm_ProjectHierarchy_TaskUser ON pm.ProjectHierarchy (TaskId, UserId);
END;
GO

-- 3. Update User Read SPs to reflect sec.UserStatus.IsActive
IF OBJECT_ID('dbo.usp_FidaTM_User_GetById', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_User_GetById;
GO
CREATE PROCEDURE dbo.usp_FidaTM_User_GetById
    @UserId INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT u.UserRegId AS UserId,
           u.loginName AS Username,
           COALESCE(u.UserRegName, u.loginName) AS FullName,
           COALESCE(u.Email, '') AS Email,
           u.Password AS PasswordHash,
           CASE WHEN u.IsSuper = 1 THEN 'SuperAdmin' WHEN u.PermissionLevel = 1 THEN 'Admin' WHEN u.PermissionLevel = 2 THEN 'ProjectMaster' ELSE 'Staff' END AS RoleName,
           u.ProfilePicture AS AvatarUrl,
           COALESCE(u.theme, 'light') AS ThemePreference,
           COALESCE(us.IsActive, CAST(1 AS BIT)) AS IsActive,
           COALESCE(u.FailedLoginAttempts, 0) AS FailedLoginAttempts,
           u.LockedUntil
    FROM dbo.UserReg u WITH (NOLOCK)
    LEFT JOIN sec.UserStatus us WITH (NOLOCK) ON us.UserId = u.UserRegId
    WHERE u.UserRegId = @UserId;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_User_GetByUsernameOrEmail', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_User_GetByUsernameOrEmail;
GO
CREATE PROCEDURE dbo.usp_FidaTM_User_GetByUsernameOrEmail
    @Identifier NVARCHAR(255)
AS
BEGIN
    SET NOCOUNT ON;
    SELECT TOP 1
           u.UserRegId AS UserId,
           u.loginName AS Username,
           COALESCE(u.UserRegName, u.loginName) AS FullName,
           COALESCE(u.Email, '') AS Email,
           u.Password AS PasswordHash,
           CASE WHEN u.IsSuper = 1 THEN 'SuperAdmin' WHEN u.PermissionLevel = 1 THEN 'Admin' WHEN u.PermissionLevel = 2 THEN 'ProjectMaster' ELSE 'Staff' END AS RoleName,
           u.ProfilePicture AS AvatarUrl,
           COALESCE(u.theme, 'light') AS ThemePreference,
           COALESCE(us.IsActive, CAST(1 AS BIT)) AS IsActive,
           COALESCE(u.FailedLoginAttempts, 0) AS FailedLoginAttempts,
           u.LockedUntil
    FROM dbo.UserReg u WITH (NOLOCK)
    LEFT JOIN sec.UserStatus us WITH (NOLOCK) ON us.UserId = u.UserRegId
    WHERE u.loginName = @Identifier OR u.Email = @Identifier;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_User_GetAll', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_User_GetAll;
GO
CREATE PROCEDURE dbo.usp_FidaTM_User_GetAll
AS
BEGIN
    SET NOCOUNT ON;
    SELECT u.UserRegId AS UserId,
           u.loginName AS Username,
           COALESCE(u.UserRegName, u.loginName) AS FullName,
           COALESCE(u.Email, '') AS Email,
           CASE WHEN u.IsSuper = 1 THEN 'SuperAdmin' WHEN u.PermissionLevel = 1 THEN 'Admin' WHEN u.PermissionLevel = 2 THEN 'ProjectMaster' ELSE 'Staff' END AS RoleName,
           u.ProfilePicture AS AvatarUrl,
           COALESCE(u.theme, 'light') AS ThemePreference,
           COALESCE(us.IsActive, CAST(1 AS BIT)) AS IsActive
    FROM dbo.UserReg u WITH (NOLOCK)
    LEFT JOIN sec.UserStatus us WITH (NOLOCK) ON us.UserId = u.UserRegId
    ORDER BY u.UserRegName;
END;
GO

IF OBJECT_ID('sec.usp_User_SetActive', 'P') IS NOT NULL DROP PROCEDURE sec.usp_User_SetActive;
GO
CREATE PROCEDURE sec.usp_User_SetActive
    @UserId    INT,
    @IsActive  BIT,
    @UpdatedBy INT
AS
BEGIN
    SET NOCOUNT ON;
    IF EXISTS (SELECT 1 FROM sec.UserStatus WHERE UserId = @UserId)
        UPDATE sec.UserStatus SET IsActive = @IsActive, UpdatedBy = @UpdatedBy, UpdatedAt = SYSUTCDATETIME() WHERE UserId = @UserId;
    ELSE
        INSERT INTO sec.UserStatus (UserId, IsActive, UpdatedBy) VALUES (@UserId, @IsActive, @UpdatedBy);
END;
GO

-- 4. Project Hierarchy Stored Procedures
IF OBJECT_ID('pm.usp_ProjectHierarchy_GetByProject', 'P') IS NOT NULL DROP PROCEDURE pm.usp_ProjectHierarchy_GetByProject;
GO
CREATE PROCEDURE pm.usp_ProjectHierarchy_GetByProject
    @TaskId INT
AS
BEGIN
    SET NOCOUNT ON;

    -- 1. Explicit hierarchy entries
    SELECT h.HierarchyId,
           h.TaskId,
           h.UserId,
           COALESCE(u.UserRegName, u.loginName) AS FullName,
           u.loginName AS Username,
           CASE WHEN u.IsSuper = 1 THEN 'SuperAdmin' WHEN u.PermissionLevel = 1 THEN 'Admin' WHEN u.PermissionLevel = 2 THEN 'ProjectMaster' ELSE 'Staff' END AS RoleName,
           h.HierarchyLevel,
           h.RoleTitle,
           h.CanManageGantt,
           h.AssignedAt
    FROM pm.ProjectHierarchy h WITH (NOLOCK)
    INNER JOIN dbo.UserReg u WITH (NOLOCK) ON u.UserRegId = h.UserId
    WHERE h.TaskId = @TaskId

    UNION ALL

    -- 2. Default Project Owner (TaskMasterId) if not explicitly overridden
    SELECT -t.TaskMasterId AS HierarchyId,
           t.TaskId,
           t.TaskMasterId AS UserId,
           COALESCE(u.UserRegName, u.loginName) AS FullName,
           u.loginName AS Username,
           CASE WHEN u.IsSuper = 1 THEN 'SuperAdmin' WHEN u.PermissionLevel = 1 THEN 'Admin' WHEN u.PermissionLevel = 2 THEN 'ProjectMaster' ELSE 'Staff' END AS RoleName,
           1 AS HierarchyLevel,
           N'Project Owner (Default)' AS RoleTitle,
           CAST(1 AS BIT) AS CanManageGantt,
           COALESCE(t.StartDate, GETUTCDATE()) AS AssignedAt
    FROM dbo.Task_v2 t WITH (NOLOCK)
    INNER JOIN dbo.UserReg u WITH (NOLOCK) ON u.UserRegId = t.TaskMasterId
    WHERE t.TaskId = @TaskId
      AND NOT EXISTS (SELECT 1 FROM pm.ProjectHierarchy h WITH (NOLOCK) WHERE h.TaskId = @TaskId AND h.UserId = t.TaskMasterId)

    UNION ALL

    -- 3. Default SubTask Assignees on this project if not explicitly in pm.ProjectHierarchy or Owner
    SELECT DISTINCT
           -(100000 + sa.UserRegId) AS HierarchyId,
           @TaskId AS TaskId,
           sa.UserRegId AS UserId,
           COALESCE(u.UserRegName, u.loginName) AS FullName,
           u.loginName AS Username,
           CASE WHEN u.IsSuper = 1 THEN 'SuperAdmin' WHEN u.PermissionLevel = 1 THEN 'Admin' WHEN u.PermissionLevel = 2 THEN 'ProjectMaster' ELSE 'Staff' END AS RoleName,
           3 AS HierarchyLevel,
           N'Assigned Member (Default)' AS RoleTitle,
           CAST(0 AS BIT) AS CanManageGantt,
           GETUTCDATE() AS AssignedAt
    FROM dbo.SubTask_v2 st WITH (NOLOCK)
    INNER JOIN dbo.SubTask_Assignees sa WITH (NOLOCK) ON sa.SubTaskId = st.SubTaskId
    INNER JOIN dbo.UserReg u WITH (NOLOCK) ON u.UserRegId = sa.UserRegId
    INNER JOIN dbo.Task_v2 t WITH (NOLOCK) ON t.TaskId = st.TaskId
    WHERE st.TaskId = @TaskId
      AND sa.UserRegId <> t.TaskMasterId
      AND NOT EXISTS (SELECT 1 FROM pm.ProjectHierarchy h WITH (NOLOCK) WHERE h.TaskId = @TaskId AND h.UserId = sa.UserRegId)

    ORDER BY HierarchyLevel ASC, FullName ASC;
END;
GO

IF OBJECT_ID('pm.usp_ProjectHierarchy_Upsert', 'P') IS NOT NULL DROP PROCEDURE pm.usp_ProjectHierarchy_Upsert;
GO
CREATE PROCEDURE pm.usp_ProjectHierarchy_Upsert
    @TaskId         INT,
    @UserId         INT,
    @HierarchyLevel INT,
    @RoleTitle      NVARCHAR(80),
    @CanManageGantt BIT,
    @AssignedBy     INT
AS
BEGIN
    SET NOCOUNT ON;
    IF EXISTS (SELECT 1 FROM pm.ProjectHierarchy WHERE TaskId = @TaskId AND UserId = @UserId)
        UPDATE pm.ProjectHierarchy
        SET HierarchyLevel = @HierarchyLevel,
            RoleTitle      = @RoleTitle,
            CanManageGantt = @CanManageGantt,
            AssignedBy     = @AssignedBy,
            AssignedAt     = SYSUTCDATETIME()
        WHERE TaskId = @TaskId AND UserId = @UserId;
    ELSE
        INSERT INTO pm.ProjectHierarchy (TaskId, UserId, HierarchyLevel, RoleTitle, CanManageGantt, AssignedBy)
        VALUES (@TaskId, @UserId, @HierarchyLevel, @RoleTitle, @CanManageGantt, @AssignedBy);
END;
GO

IF OBJECT_ID('pm.usp_ProjectHierarchy_Delete', 'P') IS NOT NULL DROP PROCEDURE pm.usp_ProjectHierarchy_Delete;
GO
CREATE PROCEDURE pm.usp_ProjectHierarchy_Delete
    @TaskId INT,
    @UserId INT
AS
BEGIN
    SET NOCOUNT ON;
    DELETE FROM pm.ProjectHierarchy WHERE TaskId = @TaskId AND UserId = @UserId;
END;
GO

IF OBJECT_ID('pm.usp_Project_CanUserAccess', 'P') IS NOT NULL DROP PROCEDURE pm.usp_Project_CanUserAccess;
GO
CREATE PROCEDURE pm.usp_Project_CanUserAccess
    @TaskId   INT,
    @UserId   INT,
    @RoleName VARCHAR(50)
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @IsOwner BIT = 0;
    DECLARE @InHierarchy BIT = 0;
    DECLARE @IsAssigned BIT = 0;
    DECLARE @CanManageGantt BIT = 0;
    DECLARE @HierarchyLevel INT = 99;

    IF EXISTS (SELECT 1 FROM dbo.Task_v2 WITH (NOLOCK) WHERE TaskId = @TaskId AND TaskMasterId = @UserId)
    BEGIN
        SET @IsOwner = 1;
        SET @HierarchyLevel = 1;
        SET @CanManageGantt = 1;
    END;

    SELECT TOP 1
           @InHierarchy = 1,
           @HierarchyLevel = CASE WHEN HierarchyLevel < @HierarchyLevel THEN HierarchyLevel ELSE @HierarchyLevel END,
           @CanManageGantt = CASE WHEN @CanManageGantt = 1 OR CanManageGantt = 1 OR HierarchyLevel <= 2 THEN 1 ELSE 0 END
    FROM pm.ProjectHierarchy WITH (NOLOCK)
    WHERE TaskId = @TaskId AND UserId = @UserId;

    IF EXISTS (
        SELECT 1
        FROM dbo.SubTask_v2 st WITH (NOLOCK)
        INNER JOIN dbo.SubTask_Assignees sa WITH (NOLOCK) ON sa.SubTaskId = st.SubTaskId
        WHERE st.TaskId = @TaskId AND sa.UserRegId = @UserId
    )
        SET @IsAssigned = 1;

    DECLARE @CanView BIT = CASE
        WHEN @RoleName IN ('SuperAdmin', 'Admin') THEN 1
        WHEN @RoleName = 'ProjectMaster' AND (@IsOwner = 1 OR @InHierarchy = 1 OR @IsAssigned = 1) THEN 1
        WHEN @InHierarchy = 1 OR @IsAssigned = 1 THEN 1
        ELSE 0
    END;

    IF @RoleName IN ('SuperAdmin', 'Admin')
        SET @CanManageGantt = 1;

    SELECT @CanView AS CanView, @CanManageGantt AS CanManageGantt, @HierarchyLevel AS HierarchyLevel, @IsOwner AS IsOwner;
END;
GO

-- 5. Role-Scoped Project Summary & Project List SPs
IF OBJECT_ID('dbo.usp_FidaTM_Project_GetSummary', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Project_GetSummary;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Project_GetSummary
    @IncludeHidden BIT = 0,
    @ViewerUserId  INT = NULL,
    @ViewerRole    VARCHAR(50) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT
        COALESCE(SUM(CASE WHEN COALESCE(t.StatusId, 1) = 1 THEN 1 ELSE 0 END), 0) AS TodoCount,
        COALESCE(SUM(CASE WHEN t.StatusId = 2 THEN 1 ELSE 0 END), 0)              AS InProgressCount,
        COALESCE(SUM(CASE WHEN t.StatusId = 3 THEN 1 ELSE 0 END), 0)              AS CompletedCount,
        COUNT(1)                                                                   AS TotalProjects
    FROM dbo.Task_v2 t WITH (NOLOCK)
    WHERE (@IncludeHidden = 1 OR COALESCE(t.IsVisible, 1) = 1)
      AND (
          @ViewerUserId IS NULL
          OR @ViewerRole IN ('SuperAdmin', 'Admin')
          OR (@ViewerRole = 'ProjectMaster' AND t.TaskMasterId = @ViewerUserId)
          OR EXISTS (SELECT 1 FROM pm.ProjectHierarchy ph WITH (NOLOCK) WHERE ph.TaskId = t.TaskId AND ph.UserId = @ViewerUserId)
          OR EXISTS (
              SELECT 1 FROM dbo.SubTask_v2 st WITH (NOLOCK)
              INNER JOIN dbo.SubTask_Assignees sa WITH (NOLOCK) ON sa.SubTaskId = st.SubTaskId
              WHERE st.TaskId = t.TaskId AND sa.UserRegId = @ViewerUserId
          )
      );
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_Project_GetAll', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Project_GetAll;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Project_GetAll
    @ClientId      INT = NULL,
    @Search        NVARCHAR(200) = NULL,
    @StatusId      INT = NULL,
    @TaskMasterId  INT = NULL,
    @IncludeHidden BIT = 0,
    @ViewerUserId  INT = NULL,
    @ViewerRole    VARCHAR(50) = NULL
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
      AND (
          @ViewerUserId IS NULL
          OR @ViewerRole IN ('SuperAdmin', 'Admin')
          OR (@ViewerRole = 'ProjectMaster' AND t.TaskMasterId = @ViewerUserId)
          OR EXISTS (SELECT 1 FROM pm.ProjectHierarchy ph WITH (NOLOCK) WHERE ph.TaskId = t.TaskId AND ph.UserId = @ViewerUserId)
          OR EXISTS (
              SELECT 1 FROM dbo.SubTask_v2 st WITH (NOLOCK)
              INNER JOIN dbo.SubTask_Assignees sa WITH (NOLOCK) ON sa.SubTaskId = st.SubTaskId
              WHERE st.TaskId = t.TaskId AND sa.UserRegId = @ViewerUserId
          )
      )
      AND (@SearchPattern IS NULL OR t.TaskName LIKE @SearchPattern OR u.UserRegName LIKE @SearchPattern OR CAST(t.TaskId AS VARCHAR(20)) = @Search)
    ORDER BY t.TaskId DESC;
END;
GO
