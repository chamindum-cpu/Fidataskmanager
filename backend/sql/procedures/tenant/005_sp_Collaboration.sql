-- ============================================================================
-- Tenant DB — Collaboration Stored Procedures
-- (WorkLogs/TimeLogs, Milestones, Comments, Documents, Notifications, AuditLogs)
-- ============================================================================

-- WorkLogs
IF OBJECT_ID('dbo.usp_FidaTM_WorkLog_GetBySubTask', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_WorkLog_GetBySubTask;
GO
CREATE PROCEDURE dbo.usp_FidaTM_WorkLog_GetBySubTask
    @SubTaskId INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT w.id AS WorkLogId, w.subTaskId AS SubTaskId, w.userId AS UserId,
           u.UserRegName AS UserFullName, w.start AS StartTime,
           CASE WHEN w.isStopped = 1 THEN w.[end] ELSE NULL END AS EndTime,
           CASE WHEN w.isStopped = 1 AND w.[end] IS NOT NULL THEN DATEDIFF(SECOND, w.start, w.[end]) ELSE NULL END AS DurationSeconds
    FROM dbo.TimeLogs w WITH (NOLOCK)
    LEFT JOIN dbo.UserReg u WITH (NOLOCK) ON u.UserRegId = w.userId
    WHERE w.subTaskId = @SubTaskId
    ORDER BY w.start DESC;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_WorkLog_GetActiveTimer', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_WorkLog_GetActiveTimer;
GO
CREATE PROCEDURE dbo.usp_FidaTM_WorkLog_GetActiveTimer
    @SubTaskId INT,
    @UserId    INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT TOP 1 id AS WorkLogId, subTaskId AS SubTaskId, userId AS UserId, start AS StartTime,
           CASE WHEN isStopped = 1 THEN [end] ELSE NULL END AS EndTime
    FROM dbo.TimeLogs WITH (NOLOCK)
    WHERE subTaskId = @SubTaskId AND userId = @UserId AND ([end] IS NULL OR isStopped = 0)
    ORDER BY start DESC;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_WorkLog_GetById', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_WorkLog_GetById;
GO
CREATE PROCEDURE dbo.usp_FidaTM_WorkLog_GetById
    @WorkLogId INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT id AS WorkLogId, subTaskId AS SubTaskId, userId AS UserId, start AS StartTime,
           CASE WHEN isStopped = 1 THEN [end] ELSE NULL END AS EndTime
    FROM dbo.TimeLogs WITH (NOLOCK)
    WHERE id = @WorkLogId;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_WorkLog_Start', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_WorkLog_Start;
GO
CREATE PROCEDURE dbo.usp_FidaTM_WorkLog_Start
    @SubTaskId INT,
    @UserId    INT,
    @StartTime DATETIME,
    @EndTime   DATETIME = NULL
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @TaskId INT;
    SELECT @TaskId = TaskId FROM dbo.SubTask_v2 WITH (NOLOCK) WHERE SubTaskId = @SubTaskId;

    INSERT INTO dbo.TimeLogs (subTaskId, taskId, userId, start, [end], isStopped)
    OUTPUT INSERTED.id
    VALUES (@SubTaskId, @TaskId, @UserId, @StartTime, COALESCE(@EndTime, @StartTime), 0);
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_WorkLog_Update', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_WorkLog_Update;
GO
CREATE PROCEDURE dbo.usp_FidaTM_WorkLog_Update
    @WorkLogId INT,
    @StartTime DATETIME,
    @EndTime   DATETIME = NULL
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE dbo.TimeLogs
    SET start = @StartTime, [end] = COALESCE(@EndTime, @StartTime), isStopped = CASE WHEN @EndTime IS NOT NULL THEN 1 ELSE 0 END
    WHERE id = @WorkLogId;
END;
GO

-- Milestones
IF OBJECT_ID('dbo.usp_FidaTM_Milestone_GetByTaskId', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Milestone_GetByTaskId;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Milestone_GetByTaskId
    @TaskId INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT MilestoneId, COALESCE(TaskManId, 0) AS TaskId, SubTaskId, MilestoneName AS Title,
           CAST(Description AS NVARCHAR(MAX)) AS Description, COALESCE(Date, GETUTCDATE()) AS DueDate,
           CASE WHEN COALESCE(Progress, 0) >= 100 THEN CAST(1 AS BIT) ELSE CAST(0 AS BIT) END AS IsCompleted,
           COALESCE(MilestoneUserId, 0) AS CreatedBy
    FROM dbo.Milestone WITH (NOLOCK)
    WHERE TaskManId = @TaskId
    ORDER BY Date ASC;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_Milestone_Create', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Milestone_Create;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Milestone_Create
    @TaskId      INT,
    @SubTaskId   INT = NULL,
    @Title       NVARCHAR(250),
    @Description NVARCHAR(MAX) = NULL,
    @DueDate     DATETIME,
    @CreatedBy   INT
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO dbo.Milestone (TaskManId, SubTaskId, MilestoneName, Description, Date, Progress, MilestoneUserId)
    OUTPUT INSERTED.MilestoneId
    VALUES (@TaskId, @SubTaskId, @Title, @Description, @DueDate, 0, @CreatedBy);
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_Milestone_Toggle', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Milestone_Toggle;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Milestone_Toggle
    @MilestoneId INT,
    @IsCompleted BIT
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE dbo.Milestone SET Progress = CASE WHEN @IsCompleted = 1 THEN 100 ELSE 0 END WHERE MilestoneId = @MilestoneId;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_Milestone_Delete', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Milestone_Delete;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Milestone_Delete
    @MilestoneId INT
AS
BEGIN
    SET NOCOUNT ON;
    DELETE FROM dbo.Milestone WHERE MilestoneId = @MilestoneId;
END;
GO

-- Comments
IF OBJECT_ID('dbo.usp_FidaTM_Comment_Get', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Comment_Get;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Comment_Get
    @SubTaskId INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT c.CommentId, c.SubTaskId, c.UserId, u.UserRegName AS AuthorName,
           c.Comment AS BodyHtml, c.ImageUrls AS AttachmentsJson, c.CreatedDate AS CreatedAt
    FROM dbo.SubTask_Comments c WITH (NOLOCK)
    LEFT JOIN dbo.UserReg u WITH (NOLOCK) ON u.UserRegId = c.UserId
    WHERE COALESCE(c.IsActive, 1) = 1 AND (@SubTaskId IS NULL OR c.SubTaskId = @SubTaskId)
    ORDER BY c.CreatedDate DESC;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_Comment_Create', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Comment_Create;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Comment_Create
    @SubTaskId       INT = NULL,
    @UserId          INT,
    @BodyHtml        NVARCHAR(MAX),
    @AttachmentsJson NVARCHAR(MAX) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO dbo.SubTask_Comments (SubTaskId, UserId, Comment, ImageUrls, CreatedDate, UpdatedDate, IsActive)
    OUTPUT INSERTED.CommentId
    VALUES (@SubTaskId, @UserId, @BodyHtml, @AttachmentsJson, SYSUTCDATETIME(), SYSUTCDATETIME(), 1);
END;
GO

-- Documents
IF OBJECT_ID('dbo.usp_FidaTM_Document_GetAll', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Document_GetAll;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Document_GetAll
    @TaskId INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT id AS DocumentId, task_id AS TaskId, document_name AS OriginalName, document_name AS StoredName,
           COALESCE(file_type, 'application/octet-stream') AS MimeType, COALESCE(file_size, 0) AS SizeBytes,
           COALESCE(uploaded_by, 0) AS UploadedBy, COALESCE(upload_date, GETUTCDATE()) AS CreatedAt
    FROM dbo.documents WITH (NOLOCK)
    WHERE (@TaskId IS NULL OR task_id = @TaskId)
    ORDER BY id DESC;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_Document_GetById', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Document_GetById;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Document_GetById
    @DocumentId INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT id AS DocumentId, task_id AS TaskId, document_name AS OriginalName, document_name AS StoredName,
           COALESCE(file_type, 'application/octet-stream') AS MimeType, COALESCE(file_size, 0) AS SizeBytes,
           COALESCE(uploaded_by, 0) AS UploadedBy, COALESCE(upload_date, GETUTCDATE()) AS CreatedAt
    FROM dbo.documents WITH (NOLOCK)
    WHERE id = @DocumentId;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_Document_Create', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Document_Create;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Document_Create
    @TaskId     INT = NULL,
    @StoredName NVARCHAR(300),
    @MimeType   NVARCHAR(150),
    @SizeBytes  BIGINT,
    @UploadedBy INT
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO dbo.documents (task_id, document_name, file_type, file_size, uploaded_by, upload_date, created_at, updated_at)
    OUTPUT INSERTED.id
    VALUES (@TaskId, @StoredName, @MimeType, @SizeBytes, @UploadedBy, GETUTCDATE(), GETUTCDATE(), GETUTCDATE());
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_Document_Delete', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Document_Delete;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Document_Delete
    @DocumentId INT
AS
BEGIN
    SET NOCOUNT ON;
    DELETE FROM dbo.documents WHERE id = @DocumentId;
END;
GO

-- Notifications
IF OBJECT_ID('dbo.usp_FidaTM_Notification_GetByUser', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Notification_GetByUser;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Notification_GetByUser
    @UserId INT,
    @Take   INT = 50
AS
BEGIN
    SET NOCOUNT ON;
    IF @Take < 1 SET @Take = 50;
    IF @Take > 200 SET @Take = 200;
    SELECT TOP (@Take) NotificationId, UserId, Type, Title, Message, LinkUrl, IsRead, CreatedAt
    FROM dbo.Notifications WITH (NOLOCK)
    WHERE UserId = @UserId
    ORDER BY CreatedAt DESC;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_Notification_Create', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Notification_Create;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Notification_Create
    @UserId  INT,
    @Type    VARCHAR(50),
    @Title   NVARCHAR(200),
    @Message NVARCHAR(500),
    @LinkUrl NVARCHAR(300) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO dbo.Notifications (UserId, Type, Title, Message, LinkUrl)
    OUTPUT INSERTED.NotificationId
    VALUES (@UserId, @Type, @Title, @Message, @LinkUrl);
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_Notification_MarkRead', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Notification_MarkRead;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Notification_MarkRead
    @NotificationId INT,
    @UserId         INT
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE dbo.Notifications SET IsRead = 1 WHERE NotificationId = @NotificationId AND UserId = @UserId;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_Notification_MarkAllRead', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Notification_MarkAllRead;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Notification_MarkAllRead
    @UserId INT
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE dbo.Notifications SET IsRead = 1 WHERE UserId = @UserId AND IsRead = 0;
END;
GO

-- AuditLogs
IF OBJECT_ID('dbo.usp_FidaTM_AuditLog_Write', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_AuditLog_Write;
GO
CREATE PROCEDURE dbo.usp_FidaTM_AuditLog_Write
    @UserId        INT = NULL,
    @Action        VARCHAR(100),
    @EntityType    VARCHAR(100) = NULL,
    @EntityId      VARCHAR(100) = NULL,
    @OldValuesJson NVARCHAR(MAX) = NULL,
    @NewValuesJson NVARCHAR(MAX) = NULL,
    @IpAddress     VARCHAR(64) = NULL,
    @UserAgent     NVARCHAR(300) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO dbo.AuditLogs (UserId, Action, EntityType, EntityId, OldValuesJson, NewValuesJson, IpAddress, UserAgent)
    VALUES (@UserId, @Action, @EntityType, @EntityId, @OldValuesJson, @NewValuesJson, @IpAddress, @UserAgent);
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_AuditLog_GetRecent', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_AuditLog_GetRecent;
GO
CREATE PROCEDURE dbo.usp_FidaTM_AuditLog_GetRecent
    @Take INT = 100
AS
BEGIN
    SET NOCOUNT ON;
    IF @Take < 1 SET @Take = 100;
    IF @Take > 500 SET @Take = 500;
    SELECT TOP (@Take) AuditId, UserId, Action, EntityType, EntityId, OldValuesJson, NewValuesJson, IpAddress, UserAgent, CreatedAt
    FROM dbo.AuditLogs WITH (NOLOCK)
    ORDER BY CreatedAt DESC;
END;
GO
