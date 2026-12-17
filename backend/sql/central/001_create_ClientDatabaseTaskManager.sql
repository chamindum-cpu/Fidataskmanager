-- ============================================================================
-- Central Multi-Tenant Registry Table (SmartHRIS_CompanyDB)
-- Modeled after dbo.ClientDatabaseSalesFunnel for Client-Wise Routing & Logos
-- Safe / Idempotent: Can be executed repeatedly without data loss.
-- ============================================================================

IF NOT EXISTS (
    SELECT 1 FROM sys.tables WHERE name = 'ClientDatabaseTaskManager' AND schema_id = SCHEMA_ID('dbo')
)
BEGIN
    CREATE TABLE dbo.ClientDatabaseTaskManager (
        Id              INT IDENTITY(1,1) PRIMARY KEY,
        ClientCode      VARCHAR(50)    NOT NULL,
        ClientName      NVARCHAR(200)  NOT NULL,
        DatabaseName    VARCHAR(128)   NOT NULL,
        CustomerLogo    NVARCHAR(500)  NULL,
        DefaultTheme    VARCHAR(20)    NOT NULL CONSTRAINT DF_CDTM_DefaultTheme DEFAULT ('light'),
        MaxUsers        INT            NULL,
        IsActive        BIT            NOT NULL CONSTRAINT DF_CDTM_IsActive DEFAULT (1),
        CreatedAt       DATETIME2(3)   NOT NULL CONSTRAINT DF_CDTM_CreatedAt DEFAULT (SYSUTCDATETIME()),
        UpdatedAt       DATETIME2(3)   NOT NULL CONSTRAINT DF_CDTM_UpdatedAt DEFAULT (SYSUTCDATETIME()),
        CONSTRAINT UQ_ClientDatabaseTaskManager_ClientCode UNIQUE (ClientCode)
    );

    CREATE INDEX IX_ClientDatabaseTaskManager_Active
        ON dbo.ClientDatabaseTaskManager (ClientCode, IsActive)
        INCLUDE (DatabaseName, ClientName, CustomerLogo, DefaultTheme);
END;
GO

-- Seed default FIDA tenant pointing to existing TaskManagerLive database (non-destructive)
IF NOT EXISTS (SELECT 1 FROM dbo.ClientDatabaseTaskManager WHERE ClientCode = 'FIDA')
BEGIN
    INSERT INTO dbo.ClientDatabaseTaskManager (ClientCode, ClientName, DatabaseName, CustomerLogo, DefaultTheme, IsActive)
    VALUES ('FIDA', N'FIDA Global', 'TaskManagerLive', '/logos/taskman-logo.svg', 'light', 1);
END;
GO
