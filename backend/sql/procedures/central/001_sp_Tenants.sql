-- ============================================================================
-- Central DB (SmartHRIS_CompanyDB) — Tenant Stored Procedures
-- Compatible with SQL Server 2016 RTM (13.00.1601)
-- ============================================================================

IF OBJECT_ID('dbo.usp_FidaTM_Tenant_GetByClientCode', 'P') IS NOT NULL
    DROP PROCEDURE dbo.usp_FidaTM_Tenant_GetByClientCode;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Tenant_GetByClientCode
    @ClientCode VARCHAR(50)
AS
BEGIN
    SET NOCOUNT ON;
    SELECT Id, ClientCode, ClientName, DatabaseName, CustomerLogo, DefaultTheme, MaxUsers, IsActive, CreatedAt, UpdatedAt
    FROM dbo.ClientDatabaseTaskManager WITH (NOLOCK)
    WHERE UPPER(ClientCode) = UPPER(@ClientCode) AND IsActive = 1;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_Tenant_GetAllActive', 'P') IS NOT NULL
    DROP PROCEDURE dbo.usp_FidaTM_Tenant_GetAllActive;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Tenant_GetAllActive
AS
BEGIN
    SET NOCOUNT ON;
    SELECT Id, ClientCode, ClientName, DatabaseName, CustomerLogo, DefaultTheme, MaxUsers, IsActive, CreatedAt, UpdatedAt
    FROM dbo.ClientDatabaseTaskManager WITH (NOLOCK)
    WHERE IsActive = 1
    ORDER BY ClientName;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_Tenant_Create', 'P') IS NOT NULL
    DROP PROCEDURE dbo.usp_FidaTM_Tenant_Create;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Tenant_Create
    @ClientCode   VARCHAR(50),
    @ClientName   NVARCHAR(200),
    @DatabaseName VARCHAR(128),
    @CustomerLogo NVARCHAR(500) = NULL,
    @DefaultTheme VARCHAR(20) = 'light',
    @MaxUsers     INT = NULL,
    @IsActive     BIT = 1
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO dbo.ClientDatabaseTaskManager (ClientCode, ClientName, DatabaseName, CustomerLogo, DefaultTheme, MaxUsers, IsActive)
    OUTPUT INSERTED.Id
    VALUES (@ClientCode, @ClientName, @DatabaseName, @CustomerLogo, @DefaultTheme, @MaxUsers, @IsActive);
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_Tenant_Update', 'P') IS NOT NULL
    DROP PROCEDURE dbo.usp_FidaTM_Tenant_Update;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Tenant_Update
    @Id           INT,
    @ClientName   NVARCHAR(200),
    @DatabaseName VARCHAR(128),
    @CustomerLogo NVARCHAR(500) = NULL,
    @DefaultTheme VARCHAR(20) = 'light',
    @MaxUsers     INT = NULL,
    @IsActive     BIT = 1
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE dbo.ClientDatabaseTaskManager
    SET ClientName = @ClientName,
        DatabaseName = @DatabaseName,
        CustomerLogo = @CustomerLogo,
        DefaultTheme = @DefaultTheme,
        MaxUsers = @MaxUsers,
        IsActive = @IsActive,
        UpdatedAt = SYSUTCDATETIME()
    WHERE Id = @Id;
END;
GO
