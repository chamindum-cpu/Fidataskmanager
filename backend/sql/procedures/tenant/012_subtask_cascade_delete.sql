-- ============================================================================
-- Tenant DB — Cascade-delete Child SubTasks when Parent SubTask is Deleted
-- ============================================================================

IF OBJECT_ID('dbo.usp_FidaTM_SubTask_Delete', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_SubTask_Delete;
GO
CREATE PROCEDURE dbo.usp_FidaTM_SubTask_Delete
    @SubTaskId INT
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @ToDelete TABLE (SubTaskId INT PRIMARY KEY);

    ;WITH Descendants AS (
        SELECT SubTaskId FROM dbo.SubTask_v2 WITH (NOLOCK) WHERE SubTaskId = @SubTaskId
        UNION ALL
        SELECT c.SubTaskId
        FROM dbo.SubTask_v2 c WITH (NOLOCK)
        INNER JOIN Descendants d ON c.ParentSubTaskId = d.SubTaskId
    )
    INSERT INTO @ToDelete (SubTaskId)
    SELECT DISTINCT SubTaskId FROM Descendants;

    DELETE d FROM dbo.SubTaskDependencystorage d INNER JOIN @ToDelete t ON t.SubTaskId = d.SubTaskId OR t.SubTaskId = d.DependencySubTaskId;
    DELETE a FROM dbo.SubTask_Assignees a INNER JOIN @ToDelete t ON t.SubTaskId = a.SubTaskId;
    DELETE o FROM pm.SubTaskOrder o INNER JOIN @ToDelete t ON t.SubTaskId = o.SubTaskId;
    DELETE m FROM pm.SubTaskExtendedMeta m INNER JOIN @ToDelete t ON t.SubTaskId = m.SubTaskId;
    DELETE s FROM dbo.SubTask_v2 s INNER JOIN @ToDelete t ON t.SubTaskId = s.SubTaskId;
END;
GO
