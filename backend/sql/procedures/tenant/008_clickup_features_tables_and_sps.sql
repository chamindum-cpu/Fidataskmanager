-- ============================================================================
-- Tenant DB — ClickUp UX & Power Features Schema (pm.*) & Stored Procedures
-- 100% NON-DESTRUCTIVE: Zero modifications to any existing dbo.* table.
-- Compatible with SQL Server 2016 RTM (13.00.1601).
-- ============================================================================

IF NOT EXISTS (SELECT 1 FROM sys.schemas WHERE name = 'pm')
    EXEC('CREATE SCHEMA pm');
GO

-- 1. Subtask Checklists (lightweight action items inside a subtask)
IF OBJECT_ID('pm.SubTaskChecklists', 'U') IS NULL
BEGIN
    CREATE TABLE pm.SubTaskChecklists (
        ChecklistItemId INT IDENTITY(1,1) PRIMARY KEY,
        SubTaskId       INT           NOT NULL,
        Title           NVARCHAR(300) NOT NULL,
        IsChecked       BIT           NOT NULL DEFAULT 0,
        SortOrder       INT           NOT NULL DEFAULT 0,
        CreatedBy       INT           NOT NULL,
        CreatedAt       DATETIME2(3)  NOT NULL DEFAULT SYSUTCDATETIME()
    );
    CREATE INDEX IX_pm_Checklists_SubTask ON pm.SubTaskChecklists (SubTaskId, SortOrder);
END;
GO

-- 2. Watchers / Followers
IF OBJECT_ID('pm.TaskWatchers', 'U') IS NULL
BEGIN
    CREATE TABLE pm.TaskWatchers (
        WatcherId INT IDENTITY(1,1) PRIMARY KEY,
        TaskId    INT          NULL,
        SubTaskId INT          NULL,
        UserId    INT          NOT NULL,
        CreatedAt DATETIME2(3) NOT NULL DEFAULT SYSUTCDATETIME()
    );
    CREATE INDEX IX_pm_Watchers_Target ON pm.TaskWatchers (TaskId, SubTaskId, UserId);
END;
GO

-- 3. Chronological Activity Feed / Task History
IF OBJECT_ID('pm.TaskActivityFeed', 'U') IS NULL
BEGIN
    CREATE TABLE pm.TaskActivityFeed (
        ActivityId BIGINT IDENTITY(1,1) PRIMARY KEY,
        TaskId     INT           NULL,
        SubTaskId  INT           NULL,
        UserId     INT           NOT NULL,
        ActionType VARCHAR(60)   NOT NULL,
        Summary    NVARCHAR(500) NOT NULL,
        CreatedAt  DATETIME2(3)  NOT NULL DEFAULT SYSUTCDATETIME()
    );
    CREATE INDEX IX_pm_Activity_SubTask ON pm.TaskActivityFeed (SubTaskId, CreatedAt DESC);
    CREATE INDEX IX_pm_Activity_Task ON pm.TaskActivityFeed (TaskId, CreatedAt DESC);
END;
GO

-- 4. Comment Metadata (Threaded Replies, @Mentions & Emoji Reactions)
IF OBJECT_ID('pm.CommentMeta', 'U') IS NULL
BEGIN
    CREATE TABLE pm.CommentMeta (
        CommentId       INT           PRIMARY KEY,
        ParentCommentId INT           NULL,
        MentionsCsv     VARCHAR(500)  NULL,
        ReactionsJson   NVARCHAR(MAX) NOT NULL DEFAULT '{}'
    );
END;
GO

-- 5. Custom Status Workflows per Project
IF OBJECT_ID('pm.CustomStatuses', 'U') IS NULL
BEGIN
    CREATE TABLE pm.CustomStatuses (
        CustomStatusId INT IDENTITY(1,1) PRIMARY KEY,
        TaskId         INT           NULL, -- NULL = workspace template default
        StatusName     NVARCHAR(80)  NOT NULL,
        ColorHex       VARCHAR(20)   NOT NULL DEFAULT '#18A5DD',
        MappedStatusId INT           NOT NULL DEFAULT 1, -- Maps cleanly to 1=Todo, 2=InProgress, 3=Done, 4=Hold
        SortOrder      INT           NOT NULL DEFAULT 0
    );
    CREATE INDEX IX_pm_CustomStatuses_Task ON pm.CustomStatuses (TaskId, SortOrder);
END;
GO

-- 6. Custom Fields & Values
IF OBJECT_ID('pm.CustomFieldDefinitions', 'U') IS NULL
BEGIN
    CREATE TABLE pm.CustomFieldDefinitions (
        FieldId     INT IDENTITY(1,1) PRIMARY KEY,
        EntityType  VARCHAR(30)   NOT NULL DEFAULT 'SubTask', -- 'Project' or 'SubTask'
        FieldName   NVARCHAR(120) NOT NULL,
        FieldType   VARCHAR(30)   NOT NULL DEFAULT 'text',    -- 'text','number','date','select'
        OptionsJson NVARCHAR(MAX) NULL,
        IsActive    BIT           NOT NULL DEFAULT 1,
        CreatedAt   DATETIME2(3)  NOT NULL DEFAULT SYSUTCDATETIME()
    );
END;
GO

IF OBJECT_ID('pm.CustomFieldValues', 'U') IS NULL
BEGIN
    CREATE TABLE pm.CustomFieldValues (
        FieldId    INT           NOT NULL FOREIGN KEY REFERENCES pm.CustomFieldDefinitions(FieldId) ON DELETE CASCADE,
        EntityType VARCHAR(30)   NOT NULL,
        EntityId   INT           NOT NULL,
        FieldValue NVARCHAR(MAX) NULL,
        UpdatedAt  DATETIME2(3)  NOT NULL DEFAULT SYSUTCDATETIME(),
        CONSTRAINT PK_pm_CustomFieldValues PRIMARY KEY (FieldId, EntityType, EntityId)
    );
END;
GO

-- 7. User Favorites & Saved Filter Views
IF OBJECT_ID('pm.UserFavorites', 'U') IS NULL
BEGIN
    CREATE TABLE pm.UserFavorites (
        FavoriteId    INT IDENTITY(1,1) PRIMARY KEY,
        UserId        INT           NOT NULL,
        ItemType      VARCHAR(30)   NOT NULL DEFAULT 'Project', -- 'Project' or 'SavedView'
        TaskId        INT           NULL,
        Label         NVARCHAR(150) NOT NULL,
        ViewQueryJson NVARCHAR(MAX) NULL,
        CreatedAt     DATETIME2(3)  NOT NULL DEFAULT SYSUTCDATETIME()
    );
    CREATE INDEX IX_pm_Favorites_User ON pm.UserFavorites (UserId, CreatedAt DESC);
END;
GO

-- 8. No-Code Workflow Automations
IF OBJECT_ID('pm.AutomationRules', 'U') IS NULL
BEGIN
    CREATE TABLE pm.AutomationRules (
        RuleId           INT IDENTITY(1,1) PRIMARY KEY,
        RuleName         NVARCHAR(200) NOT NULL,
        TriggerType      VARCHAR(60)   NOT NULL, -- 'ALL_SUBTASKS_DONE', 'SUBTASK_COMPLETED', 'SUBTASK_CREATED', 'SUBTASK_OVERDUE'
        ActionType       VARCHAR(60)   NOT NULL, -- 'COMPLETE_PROJECT', 'NOTIFY_PROJECT_MASTER', 'SET_HIGH_PRIORITY'
        ActionConfigJson NVARCHAR(MAX) NULL,
        IsActive         BIT           NOT NULL DEFAULT 1,
        TriggerCount     INT           NOT NULL DEFAULT 0,
        LastTriggeredAt  DATETIME2(3)  NULL,
        CreatedBy        INT           NOT NULL,
        CreatedAt        DATETIME2(3)  NOT NULL DEFAULT SYSUTCDATETIME()
    );
END;
GO

-- Seed 2 helpful default automations if empty
IF NOT EXISTS (SELECT 1 FROM pm.AutomationRules)
BEGIN
    INSERT INTO pm.AutomationRules (RuleName, TriggerType, ActionType, IsActive, CreatedBy)
    VALUES
        (N'Auto-complete Project when all Subtasks reach 100%', 'ALL_SUBTASKS_DONE', 'COMPLETE_PROJECT', 1, 1),
        (N'Notify Project Master when a Subtask is completed',  'SUBTASK_COMPLETED', 'NOTIFY_PROJECT_MASTER', 1, 1);
END;
GO

-- 9. SubTask Extended Metadata (Time Estimates, Agile Sprint Points, Recurring Pattern, CustomStatusId)
IF OBJECT_ID('pm.SubTaskExtendedMeta', 'U') IS NULL
BEGIN
    CREATE TABLE pm.SubTaskExtendedMeta (
        SubTaskId         INT           PRIMARY KEY,
        EstimatedHours    DECIMAL(9,2)  NOT NULL DEFAULT 0,
        SprintPoints      INT           NOT NULL DEFAULT 0,
        SprintName        NVARCHAR(100) NULL,
        RecurrencePattern VARCHAR(30)   NOT NULL DEFAULT 'NONE', -- 'NONE','DAILY','WEEKLY','MONTHLY'
        CustomStatusId    INT           NULL,
        UpdatedAt         DATETIME2(3)  NOT NULL DEFAULT SYSUTCDATETIME()
    );
END;
GO

-- 10. Collaborative Project Docs / Wiki (ClickUp Docs)
IF OBJECT_ID('pm.ProjectDocs', 'U') IS NULL
BEGIN
    CREATE TABLE pm.ProjectDocs (
        DocId       INT IDENTITY(1,1) PRIMARY KEY,
        TaskId      INT           NULL,
        Title       NVARCHAR(250) NOT NULL,
        ContentHtml NVARCHAR(MAX) NOT NULL DEFAULT '',
        UpdatedBy   INT           NOT NULL,
        CreatedAt   DATETIME2(3)  NOT NULL DEFAULT SYSUTCDATETIME(),
        UpdatedAt   DATETIME2(3)  NOT NULL DEFAULT SYSUTCDATETIME()
    );
    CREATE INDEX IX_pm_Docs_Task ON pm.ProjectDocs (TaskId, UpdatedAt DESC);
END;
GO

-- ============================================================================
-- STORED PROCEDURES (pm.usp_*)
-- ============================================================================

-- A. Checklists
IF OBJECT_ID('pm.usp_Checklist_GetBySubTask', 'P') IS NOT NULL DROP PROCEDURE pm.usp_Checklist_GetBySubTask;
GO
CREATE PROCEDURE pm.usp_Checklist_GetBySubTask
    @SubTaskId INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT ChecklistItemId, SubTaskId, Title, IsChecked, SortOrder, CreatedBy, CreatedAt
    FROM pm.SubTaskChecklists WITH (NOLOCK)
    WHERE SubTaskId = @SubTaskId
    ORDER BY SortOrder, ChecklistItemId;
END;
GO

IF OBJECT_ID('pm.usp_Checklist_Add', 'P') IS NOT NULL DROP PROCEDURE pm.usp_Checklist_Add;
GO
CREATE PROCEDURE pm.usp_Checklist_Add
    @SubTaskId INT,
    @Title     NVARCHAR(300),
    @CreatedBy INT
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO pm.SubTaskChecklists (SubTaskId, Title, IsChecked, CreatedBy)
    OUTPUT INSERTED.ChecklistItemId
    VALUES (@SubTaskId, @Title, 0, @CreatedBy);
END;
GO

IF OBJECT_ID('pm.usp_Checklist_Toggle', 'P') IS NOT NULL DROP PROCEDURE pm.usp_Checklist_Toggle;
GO
CREATE PROCEDURE pm.usp_Checklist_Toggle
    @ChecklistItemId INT,
    @IsChecked       BIT
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE pm.SubTaskChecklists SET IsChecked = @IsChecked WHERE ChecklistItemId = @ChecklistItemId;
END;
GO

IF OBJECT_ID('pm.usp_Checklist_Delete', 'P') IS NOT NULL DROP PROCEDURE pm.usp_Checklist_Delete;
GO
CREATE PROCEDURE pm.usp_Checklist_Delete
    @ChecklistItemId INT
AS
BEGIN
    SET NOCOUNT ON;
    DELETE FROM pm.SubTaskChecklists WHERE ChecklistItemId = @ChecklistItemId;
END;
GO

-- B. Watchers
IF OBJECT_ID('pm.usp_Watcher_GetBySubTask', 'P') IS NOT NULL DROP PROCEDURE pm.usp_Watcher_GetBySubTask;
GO
CREATE PROCEDURE pm.usp_Watcher_GetBySubTask
    @SubTaskId INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT w.WatcherId, w.SubTaskId, w.UserId, COALESCE(u.UserRegName, u.loginName) AS UserFullName, w.CreatedAt
    FROM pm.TaskWatchers w WITH (NOLOCK)
    LEFT JOIN dbo.UserReg u WITH (NOLOCK) ON u.UserRegId = w.UserId
    WHERE w.SubTaskId = @SubTaskId;
END;
GO

IF OBJECT_ID('pm.usp_Watcher_Toggle', 'P') IS NOT NULL DROP PROCEDURE pm.usp_Watcher_Toggle;
GO
CREATE PROCEDURE pm.usp_Watcher_Toggle
    @SubTaskId INT,
    @UserId    INT
AS
BEGIN
    SET NOCOUNT ON;
    IF EXISTS (SELECT 1 FROM pm.TaskWatchers WHERE SubTaskId = @SubTaskId AND UserId = @UserId)
    BEGIN
        DELETE FROM pm.TaskWatchers WHERE SubTaskId = @SubTaskId AND UserId = @UserId;
        SELECT CAST(0 AS BIT) AS IsWatching;
    END
    ELSE
    BEGIN
        INSERT INTO pm.TaskWatchers (SubTaskId, UserId) VALUES (@SubTaskId, @UserId);
        SELECT CAST(1 AS BIT) AS IsWatching;
    END;
END;
GO

-- C. Activity Feed
IF OBJECT_ID('pm.usp_Activity_Get', 'P') IS NOT NULL DROP PROCEDURE pm.usp_Activity_Get;
GO
CREATE PROCEDURE pm.usp_Activity_Get
    @TaskId    INT = NULL,
    @SubTaskId INT = NULL,
    @Take      INT = 50
AS
BEGIN
    SET NOCOUNT ON;
    SELECT TOP (@Take)
           a.ActivityId, a.TaskId, a.SubTaskId, a.UserId,
           COALESCE(u.UserRegName, u.loginName, 'System') AS UserFullName,
           a.ActionType, a.Summary, a.CreatedAt
    FROM pm.TaskActivityFeed a WITH (NOLOCK)
    LEFT JOIN dbo.UserReg u WITH (NOLOCK) ON u.UserRegId = a.UserId
    WHERE (@TaskId IS NULL OR a.TaskId = @TaskId)
      AND (@SubTaskId IS NULL OR a.SubTaskId = @SubTaskId)
    ORDER BY a.CreatedAt DESC;
END;
GO

IF OBJECT_ID('pm.usp_Activity_Write', 'P') IS NOT NULL DROP PROCEDURE pm.usp_Activity_Write;
GO
CREATE PROCEDURE pm.usp_Activity_Write
    @TaskId     INT = NULL,
    @SubTaskId  INT = NULL,
    @UserId     INT,
    @ActionType VARCHAR(60),
    @Summary    NVARCHAR(500)
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO pm.TaskActivityFeed (TaskId, SubTaskId, UserId, ActionType, Summary)
    VALUES (@TaskId, @SubTaskId, @UserId, @ActionType, @Summary);
END;
GO

-- D. Comment Meta (Threads & Reactions)
IF OBJECT_ID('pm.usp_CommentMeta_Upsert', 'P') IS NOT NULL DROP PROCEDURE pm.usp_CommentMeta_Upsert;
GO
CREATE PROCEDURE pm.usp_CommentMeta_Upsert
    @CommentId       INT,
    @ParentCommentId INT = NULL,
    @MentionsCsv     VARCHAR(500) = NULL,
    @ReactionsJson   NVARCHAR(MAX) = '{}'
AS
BEGIN
    SET NOCOUNT ON;
    IF EXISTS (SELECT 1 FROM pm.CommentMeta WHERE CommentId = @CommentId)
        UPDATE pm.CommentMeta SET ReactionsJson = @ReactionsJson WHERE CommentId = @CommentId;
    ELSE
        INSERT INTO pm.CommentMeta (CommentId, ParentCommentId, MentionsCsv, ReactionsJson)
        VALUES (@CommentId, @ParentCommentId, @MentionsCsv, @ReactionsJson);
END;
GO

IF OBJECT_ID('pm.usp_Comment_GetEnriched', 'P') IS NOT NULL DROP PROCEDURE pm.usp_Comment_GetEnriched;
GO
CREATE PROCEDURE pm.usp_Comment_GetEnriched
    @SubTaskId INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT c.CommentId, c.SubTaskId, c.UserId, u.UserRegName AS AuthorName,
           c.Comment AS BodyHtml, c.ImageUrls AS AttachmentsJson, c.CreatedDate AS CreatedAt,
           m.ParentCommentId, COALESCE(m.ReactionsJson, '{}') AS ReactionsJson
    FROM dbo.SubTask_Comments c WITH (NOLOCK)
    LEFT JOIN dbo.UserReg u WITH (NOLOCK) ON u.UserRegId = c.UserId
    LEFT JOIN pm.CommentMeta m WITH (NOLOCK) ON m.CommentId = c.CommentId
    WHERE COALESCE(c.IsActive, 1) = 1 AND c.SubTaskId = @SubTaskId
    ORDER BY c.CreatedDate ASC;
END;
GO

-- E. SubTask Extended Metadata (Estimates, Sprint Points, Recurrence, CustomStatusId)
IF OBJECT_ID('pm.usp_SubTaskMeta_GetByTask', 'P') IS NOT NULL DROP PROCEDURE pm.usp_SubTaskMeta_GetByTask;
GO
CREATE PROCEDURE pm.usp_SubTaskMeta_GetByTask
    @TaskId INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT st.SubTaskId,
           COALESCE(m.EstimatedHours, 0) AS EstimatedHours,
           COALESCE(m.SprintPoints, 0) AS SprintPoints,
           m.SprintName,
           COALESCE(m.RecurrencePattern, 'NONE') AS RecurrencePattern,
           m.CustomStatusId,
           COALESCE((SELECT SUM(DATEDIFF(SECOND, w.start, COALESCE(w.[end], GETUTCDATE())))
                     FROM dbo.TimeLogs w WITH (NOLOCK) WHERE w.subTaskId = st.SubTaskId), 0) AS TrackedSeconds
    FROM dbo.SubTask_v2 st WITH (NOLOCK)
    LEFT JOIN pm.SubTaskExtendedMeta m WITH (NOLOCK) ON m.SubTaskId = st.SubTaskId
    WHERE st.TaskId = @TaskId;
END;
GO

IF OBJECT_ID('pm.usp_SubTaskMeta_GetBySubTask', 'P') IS NOT NULL DROP PROCEDURE pm.usp_SubTaskMeta_GetBySubTask;
GO
CREATE PROCEDURE pm.usp_SubTaskMeta_GetBySubTask
    @SubTaskId INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT @SubTaskId AS SubTaskId,
           COALESCE(m.EstimatedHours, 0) AS EstimatedHours,
           COALESCE(m.SprintPoints, 0) AS SprintPoints,
           m.SprintName,
           COALESCE(m.RecurrencePattern, 'NONE') AS RecurrencePattern,
           m.CustomStatusId,
           COALESCE((SELECT SUM(DATEDIFF(SECOND, w.start, COALESCE(w.[end], GETUTCDATE())))
                     FROM dbo.TimeLogs w WITH (NOLOCK) WHERE w.subTaskId = @SubTaskId), 0) AS TrackedSeconds
    FROM (SELECT 1 AS Dummy) d
    LEFT JOIN pm.SubTaskExtendedMeta m WITH (NOLOCK) ON m.SubTaskId = @SubTaskId;
END;
GO

IF OBJECT_ID('pm.usp_SubTaskMeta_Upsert', 'P') IS NOT NULL DROP PROCEDURE pm.usp_SubTaskMeta_Upsert;
GO
CREATE PROCEDURE pm.usp_SubTaskMeta_Upsert
    @SubTaskId         INT,
    @EstimatedHours    DECIMAL(9,2),
    @SprintPoints      INT,
    @SprintName        NVARCHAR(100) = NULL,
    @RecurrencePattern VARCHAR(30) = 'NONE',
    @CustomStatusId    INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    IF EXISTS (SELECT 1 FROM pm.SubTaskExtendedMeta WHERE SubTaskId = @SubTaskId)
        UPDATE pm.SubTaskExtendedMeta
        SET EstimatedHours = @EstimatedHours, SprintPoints = @SprintPoints, SprintName = @SprintName,
            RecurrencePattern = @RecurrencePattern, CustomStatusId = @CustomStatusId, UpdatedAt = SYSUTCDATETIME()
        WHERE SubTaskId = @SubTaskId;
    ELSE
        INSERT INTO pm.SubTaskExtendedMeta (SubTaskId, EstimatedHours, SprintPoints, SprintName, RecurrencePattern, CustomStatusId)
        VALUES (@SubTaskId, @EstimatedHours, @SprintPoints, @SprintName, @RecurrencePattern, @CustomStatusId);
END;
GO

-- F. Bulk Subtask Actions (Status, Priority, DueDate, Delete)
IF OBJECT_ID('pm.usp_SubTask_BulkAction', 'P') IS NOT NULL DROP PROCEDURE pm.usp_SubTask_BulkAction;
GO
CREATE PROCEDURE pm.usp_SubTask_BulkAction
    @SubTaskIdsCsv VARCHAR(MAX),
    @Action        VARCHAR(30), -- 'STATUS', 'PRIORITY', 'DUEDATE', 'DELETE'
    @IntValue      INT = NULL,
    @DateValue     DATETIME = NULL
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @Ids TABLE (Id INT PRIMARY KEY);
    INSERT INTO @Ids (Id)
    SELECT DISTINCT TRY_CAST(value AS INT) FROM STRING_SPLIT(@SubTaskIdsCsv, ',') WHERE TRY_CAST(value AS INT) IS NOT NULL;

    IF @Action = 'STATUS' AND @IntValue IS NOT NULL
    BEGIN
        UPDATE st
        SET StatusId = @IntValue,
            CompletionPercentage = CASE WHEN @IntValue = 3 THEN 100 WHEN @IntValue = 1 THEN 0 ELSE COALESCE(st.CompletionPercentage, 50) END,
            IsComplete = CASE WHEN @IntValue = 3 THEN 1 ELSE 0 END
        FROM dbo.SubTask_v2 st INNER JOIN @Ids i ON i.Id = st.SubTaskId;
    END
    ELSE IF @Action = 'PRIORITY' AND @IntValue IS NOT NULL
    BEGIN
        UPDATE st SET PriorityId = @IntValue FROM dbo.SubTask_v2 st INNER JOIN @Ids i ON i.Id = st.SubTaskId;
    END
    ELSE IF @Action = 'DUEDATE' AND @DateValue IS NOT NULL
    BEGIN
        UPDATE st SET EndDate = @DateValue FROM dbo.SubTask_v2 st INNER JOIN @Ids i ON i.Id = st.SubTaskId;
    END
    ELSE IF @Action = 'DELETE'
    BEGIN
        DELETE d FROM dbo.SubTaskDependencystorage d INNER JOIN @Ids i ON i.Id = d.SubTaskId OR i.Id = d.DependencySubTaskId;
        DELETE a FROM dbo.SubTask_Assignees a INNER JOIN @Ids i ON i.Id = a.SubTaskId;
        DELETE st FROM dbo.SubTask_v2 st INNER JOIN @Ids i ON i.Id = st.SubTaskId;
    END;
END;
GO

-- G. Custom Statuses
IF OBJECT_ID('pm.usp_CustomStatus_GetByTask', 'P') IS NOT NULL DROP PROCEDURE pm.usp_CustomStatus_GetByTask;
GO
CREATE PROCEDURE pm.usp_CustomStatus_GetByTask
    @TaskId INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT CustomStatusId, TaskId, StatusName, ColorHex, MappedStatusId, SortOrder
    FROM pm.CustomStatuses WITH (NOLOCK)
    WHERE TaskId = @TaskId OR (@TaskId IS NOT NULL AND TaskId IS NULL)
    ORDER BY SortOrder, CustomStatusId;
END;
GO

IF OBJECT_ID('pm.usp_CustomStatus_Create', 'P') IS NOT NULL DROP PROCEDURE pm.usp_CustomStatus_Create;
GO
CREATE PROCEDURE pm.usp_CustomStatus_Create
    @TaskId         INT = NULL,
    @StatusName     NVARCHAR(80),
    @ColorHex       VARCHAR(20),
    @MappedStatusId INT,
    @SortOrder      INT = 0
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO pm.CustomStatuses (TaskId, StatusName, ColorHex, MappedStatusId, SortOrder)
    OUTPUT INSERTED.CustomStatusId
    VALUES (@TaskId, @StatusName, @ColorHex, @MappedStatusId, @SortOrder);
END;
GO

IF OBJECT_ID('pm.usp_CustomStatus_Delete', 'P') IS NOT NULL DROP PROCEDURE pm.usp_CustomStatus_Delete;
GO
CREATE PROCEDURE pm.usp_CustomStatus_Delete
    @CustomStatusId INT
AS
BEGIN
    SET NOCOUNT ON;
    DELETE FROM pm.CustomStatuses WHERE CustomStatusId = @CustomStatusId;
END;
GO

-- H. Custom Fields & Values
IF OBJECT_ID('pm.usp_CustomField_GetDefinitions', 'P') IS NOT NULL DROP PROCEDURE pm.usp_CustomField_GetDefinitions;
GO
CREATE PROCEDURE pm.usp_CustomField_GetDefinitions
    @EntityType VARCHAR(30) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT FieldId, EntityType, FieldName, FieldType, OptionsJson, IsActive, CreatedAt
    FROM pm.CustomFieldDefinitions WITH (NOLOCK)
    WHERE IsActive = 1 AND (@EntityType IS NULL OR EntityType = @EntityType)
    ORDER BY FieldId;
END;
GO

IF OBJECT_ID('pm.usp_CustomField_CreateDefinition', 'P') IS NOT NULL DROP PROCEDURE pm.usp_CustomField_CreateDefinition;
GO
CREATE PROCEDURE pm.usp_CustomField_CreateDefinition
    @EntityType  VARCHAR(30),
    @FieldName   NVARCHAR(120),
    @FieldType   VARCHAR(30),
    @OptionsJson NVARCHAR(MAX) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO pm.CustomFieldDefinitions (EntityType, FieldName, FieldType, OptionsJson)
    OUTPUT INSERTED.FieldId
    VALUES (@EntityType, @FieldName, @FieldType, @OptionsJson);
END;
GO

IF OBJECT_ID('pm.usp_CustomField_DeleteDefinition', 'P') IS NOT NULL DROP PROCEDURE pm.usp_CustomField_DeleteDefinition;
GO
CREATE PROCEDURE pm.usp_CustomField_DeleteDefinition
    @FieldId INT
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE pm.CustomFieldDefinitions SET IsActive = 0 WHERE FieldId = @FieldId;
END;
GO

IF OBJECT_ID('pm.usp_CustomField_GetValues', 'P') IS NOT NULL DROP PROCEDURE pm.usp_CustomField_GetValues;
GO
CREATE PROCEDURE pm.usp_CustomField_GetValues
    @EntityType VARCHAR(30),
    @EntityId   INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT d.FieldId, d.FieldName, d.FieldType, d.OptionsJson, v.FieldValue
    FROM pm.CustomFieldDefinitions d WITH (NOLOCK)
    LEFT JOIN pm.CustomFieldValues v WITH (NOLOCK)
        ON v.FieldId = d.FieldId AND v.EntityType = @EntityType AND v.EntityId = @EntityId
    WHERE d.IsActive = 1 AND d.EntityType = @EntityType
    ORDER BY d.FieldId;
END;
GO

IF OBJECT_ID('pm.usp_CustomField_SetValue', 'P') IS NOT NULL DROP PROCEDURE pm.usp_CustomField_SetValue;
GO
CREATE PROCEDURE pm.usp_CustomField_SetValue
    @FieldId    INT,
    @EntityType VARCHAR(30),
    @EntityId   INT,
    @FieldValue NVARCHAR(MAX) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    IF EXISTS (SELECT 1 FROM pm.CustomFieldValues WHERE FieldId = @FieldId AND EntityType = @EntityType AND EntityId = @EntityId)
        UPDATE pm.CustomFieldValues SET FieldValue = @FieldValue, UpdatedAt = SYSUTCDATETIME()
        WHERE FieldId = @FieldId AND EntityType = @EntityType AND EntityId = @EntityId;
    ELSE
        INSERT INTO pm.CustomFieldValues (FieldId, EntityType, EntityId, FieldValue)
        VALUES (@FieldId, @EntityType, @EntityId, @FieldValue);
END;
GO

-- I. Favorites & Saved Filter Views
IF OBJECT_ID('pm.usp_Favorite_GetByUser', 'P') IS NOT NULL DROP PROCEDURE pm.usp_Favorite_GetByUser;
GO
CREATE PROCEDURE pm.usp_Favorite_GetByUser
    @UserId INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT FavoriteId, UserId, ItemType, TaskId, Label, ViewQueryJson, CreatedAt
    FROM pm.UserFavorites WITH (NOLOCK)
    WHERE UserId = @UserId
    ORDER BY CreatedAt DESC;
END;
GO

IF OBJECT_ID('pm.usp_Favorite_Add', 'P') IS NOT NULL DROP PROCEDURE pm.usp_Favorite_Add;
GO
CREATE PROCEDURE pm.usp_Favorite_Add
    @UserId        INT,
    @ItemType      VARCHAR(30),
    @TaskId        INT = NULL,
    @Label         NVARCHAR(150),
    @ViewQueryJson NVARCHAR(MAX) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    IF @TaskId IS NOT NULL AND EXISTS (SELECT 1 FROM pm.UserFavorites WHERE UserId = @UserId AND TaskId = @TaskId AND ItemType = 'Project')
    BEGIN
        SELECT FavoriteId FROM pm.UserFavorites WHERE UserId = @UserId AND TaskId = @TaskId AND ItemType = 'Project';
        RETURN;
    END;
    INSERT INTO pm.UserFavorites (UserId, ItemType, TaskId, Label, ViewQueryJson)
    OUTPUT INSERTED.FavoriteId
    VALUES (@UserId, @ItemType, @TaskId, @Label, @ViewQueryJson);
END;
GO

IF OBJECT_ID('pm.usp_Favorite_Delete', 'P') IS NOT NULL DROP PROCEDURE pm.usp_Favorite_Delete;
GO
CREATE PROCEDURE pm.usp_Favorite_Delete
    @FavoriteId INT,
    @UserId     INT
AS
BEGIN
    SET NOCOUNT ON;
    DELETE FROM pm.UserFavorites WHERE FavoriteId = @FavoriteId AND UserId = @UserId;
END;
GO

-- J. Automations
IF OBJECT_ID('pm.usp_Automation_GetAll', 'P') IS NOT NULL DROP PROCEDURE pm.usp_Automation_GetAll;
GO
CREATE PROCEDURE pm.usp_Automation_GetAll
AS
BEGIN
    SET NOCOUNT ON;
    SELECT RuleId, RuleName, TriggerType, ActionType, ActionConfigJson, IsActive, TriggerCount, LastTriggeredAt, CreatedBy, CreatedAt
    FROM pm.AutomationRules WITH (NOLOCK)
    ORDER BY RuleId DESC;
END;
GO

IF OBJECT_ID('pm.usp_Automation_Create', 'P') IS NOT NULL DROP PROCEDURE pm.usp_Automation_Create;
GO
CREATE PROCEDURE pm.usp_Automation_Create
    @RuleName         NVARCHAR(200),
    @TriggerType      VARCHAR(60),
    @ActionType       VARCHAR(60),
    @ActionConfigJson NVARCHAR(MAX) = NULL,
    @CreatedBy        INT
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO pm.AutomationRules (RuleName, TriggerType, ActionType, ActionConfigJson, IsActive, CreatedBy)
    OUTPUT INSERTED.RuleId
    VALUES (@RuleName, @TriggerType, @ActionType, @ActionConfigJson, 1, @CreatedBy);
END;
GO

IF OBJECT_ID('pm.usp_Automation_Toggle', 'P') IS NOT NULL DROP PROCEDURE pm.usp_Automation_Toggle;
GO
CREATE PROCEDURE pm.usp_Automation_Toggle
    @RuleId   INT,
    @IsActive BIT
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE pm.AutomationRules SET IsActive = @IsActive WHERE RuleId = @RuleId;
END;
GO

IF OBJECT_ID('pm.usp_Automation_RecordTrigger', 'P') IS NOT NULL DROP PROCEDURE pm.usp_Automation_RecordTrigger;
GO
CREATE PROCEDURE pm.usp_Automation_RecordTrigger
    @RuleId INT
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE pm.AutomationRules SET TriggerCount = TriggerCount + 1, LastTriggeredAt = SYSUTCDATETIME() WHERE RuleId = @RuleId;
END;
GO

IF OBJECT_ID('pm.usp_Automation_Delete', 'P') IS NOT NULL DROP PROCEDURE pm.usp_Automation_Delete;
GO
CREATE PROCEDURE pm.usp_Automation_Delete
    @RuleId INT
AS
BEGIN
    SET NOCOUNT ON;
    DELETE FROM pm.AutomationRules WHERE RuleId = @RuleId;
END;
GO

-- K. Collaborative Docs / Wiki
IF OBJECT_ID('pm.usp_Doc_GetAll', 'P') IS NOT NULL DROP PROCEDURE pm.usp_Doc_GetAll;
GO
CREATE PROCEDURE pm.usp_Doc_GetAll
    @TaskId INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT d.DocId, d.TaskId, t.TaskName, d.Title, d.ContentHtml, d.UpdatedBy,
           COALESCE(u.UserRegName, u.loginName) AS UpdatedByName, d.CreatedAt, d.UpdatedAt
    FROM pm.ProjectDocs d WITH (NOLOCK)
    LEFT JOIN dbo.Task_v2 t WITH (NOLOCK) ON t.TaskId = d.TaskId
    LEFT JOIN dbo.UserReg u WITH (NOLOCK) ON u.UserRegId = d.UpdatedBy
    WHERE (@TaskId IS NULL OR d.TaskId = @TaskId)
    ORDER BY d.UpdatedAt DESC;
END;
GO

IF OBJECT_ID('pm.usp_Doc_Save', 'P') IS NOT NULL DROP PROCEDURE pm.usp_Doc_Save;
GO
CREATE PROCEDURE pm.usp_Doc_Save
    @DocId       INT = NULL,
    @TaskId      INT = NULL,
    @Title       NVARCHAR(250),
    @ContentHtml NVARCHAR(MAX),
    @UpdatedBy   INT
AS
BEGIN
    SET NOCOUNT ON;
    IF @DocId IS NOT NULL AND EXISTS (SELECT 1 FROM pm.ProjectDocs WHERE DocId = @DocId)
    BEGIN
        UPDATE pm.ProjectDocs
        SET TaskId = @TaskId, Title = @Title, ContentHtml = @ContentHtml, UpdatedBy = @UpdatedBy, UpdatedAt = SYSUTCDATETIME()
        WHERE DocId = @DocId;
        SELECT @DocId;
    END
    ELSE
    BEGIN
        INSERT INTO pm.ProjectDocs (TaskId, Title, ContentHtml, UpdatedBy)
        OUTPUT INSERTED.DocId
        VALUES (@TaskId, @Title, @ContentHtml, @UpdatedBy);
    END;
END;
GO

IF OBJECT_ID('pm.usp_Doc_Delete', 'P') IS NOT NULL DROP PROCEDURE pm.usp_Doc_Delete;
GO
CREATE PROCEDURE pm.usp_Doc_Delete
    @DocId INT
AS
BEGIN
    SET NOCOUNT ON;
    DELETE FROM pm.ProjectDocs WHERE DocId = @DocId;
END;
GO

-- L. Team Workload & Capacity Summary
IF OBJECT_ID('pm.usp_Workload_GetSummary', 'P') IS NOT NULL DROP PROCEDURE pm.usp_Workload_GetSummary;
GO
CREATE PROCEDURE pm.usp_Workload_GetSummary
AS
BEGIN
    SET NOCOUNT ON;
    SELECT u.UserRegId AS UserId,
           COALESCE(u.UserRegName, u.loginName) AS FullName,
           u.loginName AS Username,
           COUNT(DISTINCT CASE WHEN COALESCE(st.IsComplete, 0) = 0 AND COALESCE(st.CompletionPercentage, 0) < 100 THEN st.SubTaskId END) AS ActiveSubTasks,
           COUNT(DISTINCT CASE WHEN COALESCE(st.IsComplete, 0) = 1 OR COALESCE(st.CompletionPercentage, 0) = 100 THEN st.SubTaskId END) AS CompletedSubTasks,
           COUNT(DISTINCT CASE WHEN COALESCE(st.IsComplete, 0) = 0 AND COALESCE(st.CompletionPercentage, 0) < 100 AND st.EndDate < GETUTCDATE() THEN st.SubTaskId END) AS OverdueSubTasks,
           COALESCE(SUM(CASE WHEN COALESCE(st.IsComplete, 0) = 0 THEN COALESCE(m.EstimatedHours, 2) ELSE 0 END), 0) AS ActiveEstimatedHours,
           COALESCE(SUM(COALESCE(m.SprintPoints, 0)), 0) AS TotalSprintPoints,
           COALESCE((SELECT SUM(DATEDIFF(SECOND, w.start, COALESCE(w.[end], GETUTCDATE()))) / 3600.0
                     FROM dbo.TimeLogs w WITH (NOLOCK) WHERE w.userId = u.UserRegId), 0) AS TotalLoggedHours
    FROM dbo.UserReg u WITH (NOLOCK)
    LEFT JOIN dbo.SubTask_Assignees sa WITH (NOLOCK) ON sa.UserRegId = u.UserRegId
    LEFT JOIN dbo.SubTask_v2 st WITH (NOLOCK) ON st.SubTaskId = sa.SubTaskId
    LEFT JOIN pm.SubTaskExtendedMeta m WITH (NOLOCK) ON m.SubTaskId = st.SubTaskId
    GROUP BY u.UserRegId, u.UserRegName, u.loginName
    ORDER BY ActiveSubTasks DESC, FullName ASC;
END;
GO
