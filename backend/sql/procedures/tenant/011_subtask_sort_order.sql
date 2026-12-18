-- ============================================================================
-- Tenant DB — SubTask SortOrder Persistence (pm.SubTaskOrder)
-- 100% NON-DESTRUCTIVE: Zero modifications to any existing dbo.* table.
-- ============================================================================

IF OBJECT_ID('pm.SubTaskOrder', 'U') IS NULL
BEGIN
    CREATE TABLE pm.SubTaskOrder (
        SubTaskId INT PRIMARY KEY,
        SortOrder INT NOT NULL
    );
END;
GO

IF OBJECT_ID('pm.usp_SubTask_Reorder', 'P') IS NOT NULL DROP PROCEDURE pm.usp_SubTask_Reorder;
GO
CREATE PROCEDURE pm.usp_SubTask_Reorder
    @SubTaskId INT,
    @SortOrder INT
AS
BEGIN
    SET NOCOUNT ON;
    IF EXISTS (SELECT 1 FROM pm.SubTaskOrder WHERE SubTaskId = @SubTaskId)
        UPDATE pm.SubTaskOrder SET SortOrder = @SortOrder WHERE SubTaskId = @SubTaskId;
    ELSE
        INSERT INTO pm.SubTaskOrder (SubTaskId, SortOrder) VALUES (@SubTaskId, @SortOrder);
END;
GO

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
           st.ImageUrl,
           COALESCE(so.SortOrder, st.SubTaskId) AS SortOrder
    FROM dbo.SubTask_v2 st WITH (NOLOCK)
    INNER JOIN dbo.Task_v2 t WITH (NOLOCK) ON t.TaskId = st.TaskId
    LEFT JOIN dbo.Priority p WITH (NOLOCK) ON p.PriorityId = st.PriorityId
    LEFT JOIN dbo.Status s WITH (NOLOCK) ON s.StatusId = st.StatusId
    LEFT JOIN pm.SubTaskOrder so WITH (NOLOCK) ON so.SubTaskId = st.SubTaskId
    WHERE st.TaskId = @TaskId
    ORDER BY COALESCE(so.SortOrder, st.SubTaskId), st.SubTaskId;
END;
GO
