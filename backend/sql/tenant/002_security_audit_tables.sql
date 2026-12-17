-- ============================================================================
-- Tenant Security, Refresh Tokens, Notifications & Audit Logging Tables
-- Idempotent additive migration safe to run on existing TaskManagerLive DB.
-- ============================================================================

IF OBJECT_ID('dbo.RefreshTokens', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.RefreshTokens (
        RefreshTokenId INT IDENTITY(1,1) PRIMARY KEY,
        UserId         INT           NOT NULL,
        TokenHash      VARCHAR(128)  NOT NULL UNIQUE, -- SHA-256 hex digest
        ExpiresAt      DATETIME2(3)  NOT NULL,
        RevokedAt      DATETIME2(3)  NULL,
        ReplacedByHash VARCHAR(128)  NULL,
        IpAddress      VARCHAR(64)   NULL,
        UserAgent      NVARCHAR(300) NULL,
        CreatedAt      DATETIME2(3)  NOT NULL DEFAULT SYSUTCDATETIME()
    );
    CREATE INDEX IX_RefreshTokens_UserId ON dbo.RefreshTokens (UserId, RevokedAt);
END;
GO

IF OBJECT_ID('dbo.PasswordResets', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.PasswordResets (
        ResetId    INT IDENTITY(1,1) PRIMARY KEY,
        UserId     INT          NOT NULL,
        TokenHash  VARCHAR(128) NOT NULL UNIQUE, -- SHA-256 hex digest
        ExpiresAt  DATETIME2(3) NOT NULL,
        UsedAt     DATETIME2(3) NULL,
        CreatedAt  DATETIME2(3) NOT NULL DEFAULT SYSUTCDATETIME()
    );
END;
GO

IF OBJECT_ID('dbo.Notifications', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Notifications (
        NotificationId INT IDENTITY(1,1) PRIMARY KEY,
        UserId         INT           NOT NULL,
        Type           VARCHAR(50)   NOT NULL, -- TASK_ASSIGNED, COMMENT, SIGN_OFF, DUE_REMINDER
        Title          NVARCHAR(200) NOT NULL,
        Message        NVARCHAR(500) NOT NULL,
        LinkUrl        NVARCHAR(300) NULL,
        IsRead         BIT           NOT NULL DEFAULT 0,
        CreatedAt      DATETIME2(3)  NOT NULL DEFAULT SYSUTCDATETIME()
    );
    CREATE INDEX IX_Notifications_User_Read ON dbo.Notifications (UserId, IsRead, CreatedAt DESC);
END;
GO

IF OBJECT_ID('dbo.AuditLogs', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.AuditLogs (
        AuditId       BIGINT IDENTITY(1,1) PRIMARY KEY,
        UserId        INT           NULL,
        Action        VARCHAR(100)  NOT NULL, -- LOGIN_SUCCESS, LOGIN_FAILED, CREATE_PROJECT, etc.
        EntityType    VARCHAR(100)  NULL,
        EntityId      VARCHAR(100)  NULL,
        OldValuesJson NVARCHAR(MAX) NULL,
        NewValuesJson NVARCHAR(MAX) NULL,
        IpAddress     VARCHAR(64)   NULL,
        UserAgent     NVARCHAR(300) NULL,
        CreatedAt     DATETIME2(3)  NOT NULL DEFAULT SYSUTCDATETIME()
    );
    CREATE INDEX IX_AuditLogs_CreatedAt ON dbo.AuditLogs (CreatedAt DESC);
    CREATE INDEX IX_AuditLogs_User_Action ON dbo.AuditLogs (UserId, Action);
END;
GO
