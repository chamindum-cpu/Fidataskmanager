-- ============================================================================
-- Tenant DB — Customer-Scoped AI Chat Sessions & History
-- 100% NON-DESTRUCTIVE: Uses pm schema only.
-- Compatible with SQL Server 2016 RTM (13.00.1601).
-- ============================================================================

IF OBJECT_ID('pm.AiChatSessions', 'U') IS NULL
BEGIN
    CREATE TABLE pm.AiChatSessions (
        SessionId  INT IDENTITY(1,1) PRIMARY KEY,
        ClientCode VARCHAR(50)   NOT NULL,
        UserId     INT           NOT NULL,
        CustomerId INT           NULL,
        Title      NVARCHAR(160) NOT NULL,
        CreatedAt  DATETIME2(3)  NOT NULL DEFAULT SYSUTCDATETIME(),
        UpdatedAt  DATETIME2(3)  NOT NULL DEFAULT SYSUTCDATETIME()
    );
    CREATE INDEX IX_pm_AiChatSessions_UserCustomer
        ON pm.AiChatSessions (ClientCode, UserId, CustomerId, UpdatedAt DESC);
END;
GO

IF OBJECT_ID('pm.AiChatMessages', 'U') IS NULL
BEGIN
    CREATE TABLE pm.AiChatMessages (
        MessageId INT IDENTITY(1,1) PRIMARY KEY,
        SessionId INT           NOT NULL,
        Role      VARCHAR(20)   NOT NULL,
        Content   NVARCHAR(MAX) NOT NULL,
        CreatedAt DATETIME2(3)  NOT NULL DEFAULT SYSUTCDATETIME(),
        CONSTRAINT FK_pm_AiChatMessages_Session
            FOREIGN KEY (SessionId) REFERENCES pm.AiChatSessions(SessionId) ON DELETE CASCADE
    );
    CREATE INDEX IX_pm_AiChatMessages_Session
        ON pm.AiChatMessages (SessionId, MessageId ASC);
END;
GO

IF OBJECT_ID('pm.usp_AiChat_GetSessions', 'P') IS NOT NULL DROP PROCEDURE pm.usp_AiChat_GetSessions;
GO
CREATE PROCEDURE pm.usp_AiChat_GetSessions
    @ClientCode VARCHAR(50),
    @UserId     INT,
    @CustomerId INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT s.SessionId,
           s.ClientCode,
           s.UserId,
           s.CustomerId,
           c.ClientName AS CustomerName,
           s.Title,
           s.CreatedAt,
           s.UpdatedAt
    FROM pm.AiChatSessions s WITH (NOLOCK)
    LEFT JOIN dbo.Clients c WITH (NOLOCK) ON c.ClientID = s.CustomerId
    WHERE s.ClientCode = @ClientCode
      AND s.UserId = @UserId
      AND (@CustomerId IS NULL OR s.CustomerId = @CustomerId)
    ORDER BY s.UpdatedAt DESC, s.SessionId DESC;
END;
GO

IF OBJECT_ID('pm.usp_AiChat_GetSessionById', 'P') IS NOT NULL DROP PROCEDURE pm.usp_AiChat_GetSessionById;
GO
CREATE PROCEDURE pm.usp_AiChat_GetSessionById
    @SessionId  INT,
    @ClientCode VARCHAR(50),
    @UserId     INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT s.SessionId,
           s.ClientCode,
           s.UserId,
           s.CustomerId,
           c.ClientName AS CustomerName,
           s.Title,
           s.CreatedAt,
           s.UpdatedAt
    FROM pm.AiChatSessions s WITH (NOLOCK)
    LEFT JOIN dbo.Clients c WITH (NOLOCK) ON c.ClientID = s.CustomerId
    WHERE s.SessionId = @SessionId
      AND s.ClientCode = @ClientCode
      AND s.UserId = @UserId;
END;
GO

IF OBJECT_ID('pm.usp_AiChat_CreateSession', 'P') IS NOT NULL DROP PROCEDURE pm.usp_AiChat_CreateSession;
GO
CREATE PROCEDURE pm.usp_AiChat_CreateSession
    @ClientCode VARCHAR(50),
    @UserId     INT,
    @CustomerId INT = NULL,
    @Title      NVARCHAR(160)
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO pm.AiChatSessions (ClientCode, UserId, CustomerId, Title)
    OUTPUT INSERTED.SessionId
    VALUES (@ClientCode, @UserId, @CustomerId, @Title);
END;
GO

IF OBJECT_ID('pm.usp_AiChat_GetMessages', 'P') IS NOT NULL DROP PROCEDURE pm.usp_AiChat_GetMessages;
GO
CREATE PROCEDURE pm.usp_AiChat_GetMessages
    @SessionId  INT,
    @ClientCode VARCHAR(50),
    @UserId     INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT m.MessageId,
           m.SessionId,
           m.Role,
           m.Content,
           m.CreatedAt
    FROM pm.AiChatMessages m WITH (NOLOCK)
    INNER JOIN pm.AiChatSessions s WITH (NOLOCK) ON s.SessionId = m.SessionId
    WHERE m.SessionId = @SessionId
      AND s.ClientCode = @ClientCode
      AND s.UserId = @UserId
    ORDER BY m.MessageId ASC;
END;
GO

IF OBJECT_ID('pm.usp_AiChat_AddMessage', 'P') IS NOT NULL DROP PROCEDURE pm.usp_AiChat_AddMessage;
GO
CREATE PROCEDURE pm.usp_AiChat_AddMessage
    @SessionId INT,
    @Role      VARCHAR(20),
    @Content   NVARCHAR(MAX)
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @NewId INT;
    INSERT INTO pm.AiChatMessages (SessionId, Role, Content)
    VALUES (@SessionId, @Role, @Content);
    SET @NewId = SCOPE_IDENTITY();

    UPDATE pm.AiChatSessions
    SET UpdatedAt = SYSUTCDATETIME()
    WHERE SessionId = @SessionId;

    SELECT MessageId, SessionId, Role, Content, CreatedAt
    FROM pm.AiChatMessages WITH (NOLOCK)
    WHERE MessageId = @NewId;
END;
GO

IF OBJECT_ID('pm.usp_AiChat_DeleteSession', 'P') IS NOT NULL DROP PROCEDURE pm.usp_AiChat_DeleteSession;
GO
CREATE PROCEDURE pm.usp_AiChat_DeleteSession
    @SessionId  INT,
    @ClientCode VARCHAR(50),
    @UserId     INT
AS
BEGIN
    SET NOCOUNT ON;
    DELETE FROM pm.AiChatSessions
    WHERE SessionId = @SessionId
      AND ClientCode = @ClientCode
      AND UserId = @UserId;
END;
GO
