-- ============================================================================
-- Tenant DB (TaskManagerLive) — Performance Indexes (Idempotent)
-- Eliminates full-table scans causing data retrieval lag on large tables.
-- ============================================================================

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_FidaTM_TaskV2_Filter' AND object_id = OBJECT_ID('dbo.Task_v2'))
    CREATE NONCLUSTERED INDEX IX_FidaTM_TaskV2_Filter
        ON dbo.Task_v2 (IsVisible, StatusId, ClientID, TaskMasterId)
        INCLUDE (TaskName, PriorityId, StartDate, EndDate, ProjectSuccessByFida);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_FidaTM_SubTaskV2_TaskId' AND object_id = OBJECT_ID('dbo.SubTask_v2'))
    CREATE NONCLUSTERED INDEX IX_FidaTM_SubTaskV2_TaskId
        ON dbo.SubTask_v2 (TaskId, ParentSubTaskId)
        INCLUDE (SubTaskName, PriorityId, StatusId, WeightageValue, CompletionPercentage, IsComplete, StartDate, EndDate, ActualStartDate, ActualEndDate);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_FidaTM_SubTaskAssignees_User' AND object_id = OBJECT_ID('dbo.SubTask_Assignees'))
    CREATE NONCLUSTERED INDEX IX_FidaTM_SubTaskAssignees_User
        ON dbo.SubTask_Assignees (UserRegId, SubTaskId);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_FidaTM_SubTaskAssignees_SubTask' AND object_id = OBJECT_ID('dbo.SubTask_Assignees'))
    CREATE NONCLUSTERED INDEX IX_FidaTM_SubTaskAssignees_SubTask
        ON dbo.SubTask_Assignees (SubTaskId, UserRegId);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_FidaTM_SubTaskDepStorage_Task' AND object_id = OBJECT_ID('dbo.SubTaskDependencystorage'))
    CREATE NONCLUSTERED INDEX IX_FidaTM_SubTaskDepStorage_Task
        ON dbo.SubTaskDependencystorage (SubTaskId, TaskId)
        INCLUDE (DependencySubTaskId);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_FidaTM_TimeLogs_SubTaskUser' AND object_id = OBJECT_ID('dbo.TimeLogs'))
    CREATE NONCLUSTERED INDEX IX_FidaTM_TimeLogs_SubTaskUser
        ON dbo.TimeLogs (subTaskId, userId, isStopped)
        INCLUDE (start, [end]);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_FidaTM_SubTaskComments_SubTask' AND object_id = OBJECT_ID('dbo.SubTask_Comments'))
    CREATE NONCLUSTERED INDEX IX_FidaTM_SubTaskComments_SubTask
        ON dbo.SubTask_Comments (SubTaskId, IsActive, CreatedDate DESC);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_FidaTM_Todos_User' AND object_id = OBJECT_ID('dbo.Todos'))
    CREATE NONCLUSTERED INDEX IX_FidaTM_Todos_User
        ON dbo.Todos (userId, isDeleted, status)
        INCLUDE (title, priority, dueDate, createdAt, updatedAt);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_FidaTM_UserReg_Login' AND object_id = OBJECT_ID('dbo.UserReg'))
    CREATE NONCLUSTERED INDEX IX_FidaTM_UserReg_Login
        ON dbo.UserReg (loginName, Email);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_FidaTM_Notifications_User' AND object_id = OBJECT_ID('dbo.Notifications'))
    CREATE NONCLUSTERED INDEX IX_FidaTM_Notifications_User
        ON dbo.Notifications (UserId, IsRead, CreatedAt DESC);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_FidaTM_AuditLogs_Created' AND object_id = OBJECT_ID('dbo.AuditLogs'))
    CREATE NONCLUSTERED INDEX IX_FidaTM_AuditLogs_Created
        ON dbo.AuditLogs (CreatedAt DESC);
GO
