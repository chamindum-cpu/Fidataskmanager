-- ============================================================================
-- Tenant DB — Role-Scoped SubTasks & Project Docs RBAC Filtering
-- 100% NON-DESTRUCTIVE: Zero modifications to any existing dbo.* table.
-- Compatible with SQL Server 2016 RTM (13.00.1601).
-- ============================================================================

IF OBJECT_ID('dbo.usp_FidaTM_SubTask_GetRecentProgress', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_SubTask_GetRecentProgress;
GO
CREATE PROCEDURE dbo.usp_FidaTM_SubTask_GetRecentProgress
    @Page         INT = 1,
    @PageSize     INT = 20,
    @ViewerUserId INT = NULL,
    @ViewerRole   VARCHAR(50) = NULL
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
    WHERE (
        @ViewerUserId IS NULL
        OR @ViewerRole IN ('SuperAdmin', 'Admin')
        OR (@ViewerRole = 'ProjectMaster' AND t.TaskMasterId = @ViewerUserId)
        OR EXISTS (SELECT 1 FROM pm.ProjectHierarchy ph WITH (NOLOCK) WHERE ph.TaskId = t.TaskId AND ph.UserId = @ViewerUserId)
        OR EXISTS (SELECT 1 FROM dbo.SubTask_Assignees sa WITH (NOLOCK) WHERE sa.SubTaskId = st.SubTaskId AND sa.UserRegId = @ViewerUserId)
        OR EXISTS (
            SELECT 1 FROM dbo.SubTask_v2 st2 WITH (NOLOCK)
            INNER JOIN dbo.SubTask_Assignees sa2 WITH (NOLOCK) ON sa2.SubTaskId = st2.SubTaskId
            WHERE st2.TaskId = t.TaskId AND sa2.UserRegId = @ViewerUserId
        )
    )
    ORDER BY st.SubTaskId DESC
    OFFSET @Offset ROWS FETCH NEXT @PageSize ROWS ONLY;
END;
GO

IF OBJECT_ID('pm.usp_Doc_GetAll', 'P') IS NOT NULL DROP PROCEDURE pm.usp_Doc_GetAll;
GO
CREATE PROCEDURE pm.usp_Doc_GetAll
    @TaskId       INT = NULL,
    @ViewerUserId INT = NULL,
    @ViewerRole   VARCHAR(50) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT d.DocId, d.TaskId, t.TaskName, d.Title, d.ContentHtml, d.UpdatedBy,
           COALESCE(u.UserRegName, u.loginName) AS UpdatedByName, d.CreatedAt, d.UpdatedAt
    FROM pm.ProjectDocs d WITH (NOLOCK)
    LEFT JOIN dbo.Task_v2 t WITH (NOLOCK) ON t.TaskId = d.TaskId
    LEFT JOIN dbo.UserReg u WITH (NOLOCK) ON u.UserRegId = d.UpdatedBy
    WHERE (@TaskId IS NULL OR d.TaskId = @TaskId)
      AND (
          d.TaskId IS NULL
          OR @ViewerUserId IS NULL
          OR @ViewerRole IN ('SuperAdmin', 'Admin')
          OR (@ViewerRole = 'ProjectMaster' AND t.TaskMasterId = @ViewerUserId)
          OR EXISTS (SELECT 1 FROM pm.ProjectHierarchy ph WITH (NOLOCK) WHERE ph.TaskId = d.TaskId AND ph.UserId = @ViewerUserId)
          OR EXISTS (
              SELECT 1 FROM dbo.SubTask_v2 st WITH (NOLOCK)
              INNER JOIN dbo.SubTask_Assignees sa WITH (NOLOCK) ON sa.SubTaskId = st.SubTaskId
              WHERE st.TaskId = d.TaskId AND sa.UserRegId = @ViewerUserId
          )
      )
    ORDER BY d.UpdatedAt DESC;
END;
GO
