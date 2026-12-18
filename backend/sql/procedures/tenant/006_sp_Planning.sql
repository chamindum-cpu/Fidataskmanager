-- ============================================================================
-- Tenant DB — Planning Stored Procedures
-- (Templates, Todos, Clients, ClientContacts, Holidays)
-- ============================================================================

-- Templates
IF OBJECT_ID('dbo.usp_FidaTM_Template_GetAll', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Template_GetAll;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Template_GetAll
AS
BEGIN
    SET NOCOUNT ON;
    SELECT TemplateId, TemplateName, COALESCE(Section, 'General') AS Section, COALESCE(TimeRange, '') AS TimeRange,
           Description, COALESCE(TemplateData, '[]') AS StructureJson, COALESCE(CreatedBy, 0) AS CreatedBy,
           COALESCE(CreatedAt, GETUTCDATE()) AS CreatedAt
    FROM dbo.ProjectTemplates WITH (NOLOCK)
    ORDER BY Section, TemplateName;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_Template_GetById', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Template_GetById;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Template_GetById
    @TemplateId INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT TemplateId, TemplateName, COALESCE(Section, 'General') AS Section, COALESCE(TimeRange, '') AS TimeRange,
           Description, COALESCE(TemplateData, '[]') AS StructureJson, COALESCE(CreatedBy, 0) AS CreatedBy,
           COALESCE(CreatedAt, GETUTCDATE()) AS CreatedAt
    FROM dbo.ProjectTemplates WITH (NOLOCK)
    WHERE TemplateId = @TemplateId;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_Template_Create', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Template_Create;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Template_Create
    @TemplateName  NVARCHAR(200),
    @Section       NVARCHAR(150),
    @TimeRange     NVARCHAR(100),
    @Description   NVARCHAR(MAX) = NULL,
    @StructureJson NVARCHAR(MAX),
    @CreatedBy     INT
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO dbo.ProjectTemplates (TemplateName, Section, TimeRange, Description, TemplateData, CreatedBy, CreatedAt)
    OUTPUT INSERTED.TemplateId
    VALUES (@TemplateName, @Section, @TimeRange, @Description, @StructureJson, @CreatedBy, GETUTCDATE());
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_Template_Update', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Template_Update;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Template_Update
    @TemplateId    INT,
    @TemplateName  NVARCHAR(200),
    @Section       NVARCHAR(150),
    @TimeRange     NVARCHAR(100),
    @Description   NVARCHAR(MAX) = NULL,
    @StructureJson NVARCHAR(MAX)
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE dbo.ProjectTemplates
    SET TemplateName = @TemplateName, Section = @Section, TimeRange = @TimeRange,
        Description = @Description, TemplateData = @StructureJson
    WHERE TemplateId = @TemplateId;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_Template_Delete', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Template_Delete;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Template_Delete
    @TemplateId INT
AS
BEGIN
    SET NOCOUNT ON;
    DELETE FROM dbo.ProjectTemplates WHERE TemplateId = @TemplateId;
END;
GO

-- Todos
IF OBJECT_ID('dbo.usp_FidaTM_Todo_GetByUser', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Todo_GetByUser;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Todo_GetByUser
    @UserId  INT,
    @Status  NVARCHAR(50) = NULL,
    @DueDate DATE = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT id AS TodoId, userId AS UserId, title AS Title, COALESCE(priority, 'Medium') AS Priority,
           COALESCE(status, 'Pending') AS Status, dueDate AS DueDate,
           COALESCE(createdAt, GETUTCDATE()) AS CreatedAt, COALESCE(updatedAt, GETUTCDATE()) AS UpdatedAt
    FROM dbo.Todos WITH (NOLOCK)
    WHERE userId = @UserId AND COALESCE(isDeleted, 0) = 0
      AND (@Status IS NULL OR LOWER(status) = LOWER(@Status))
      AND (@DueDate IS NULL OR CAST(dueDate AS DATE) = @DueDate)
    ORDER BY createdAt DESC;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_Todo_GetById', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Todo_GetById;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Todo_GetById
    @TodoId INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT id AS TodoId, userId AS UserId, title AS Title, priority AS Priority, status AS Status, dueDate AS DueDate
    FROM dbo.Todos WITH (NOLOCK)
    WHERE id = @TodoId AND COALESCE(isDeleted, 0) = 0;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_Todo_Create', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Todo_Create;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Todo_Create
    @UserId   INT,
    @Title    NVARCHAR(300),
    @Priority NVARCHAR(30),
    @Status   NVARCHAR(30),
    @DueDate  DATETIME = NULL
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO dbo.Todos (userId, title, priority, status, dueDate, createdAt, updatedAt, isDeleted)
    OUTPUT INSERTED.id
    VALUES (@UserId, @Title, @Priority, @Status, @DueDate, GETUTCDATE(), GETUTCDATE(), 0);
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_Todo_UpdateStatus', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Todo_UpdateStatus;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Todo_UpdateStatus
    @TodoId INT,
    @Status NVARCHAR(30)
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE dbo.Todos SET status = @Status, updatedAt = GETUTCDATE() WHERE id = @TodoId;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_Todo_Delete', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Todo_Delete;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Todo_Delete
    @TodoId INT
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE dbo.Todos SET isDeleted = 1, updatedAt = GETUTCDATE() WHERE id = @TodoId;
END;
GO

-- Clients & Client Contacts
IF OBJECT_ID('dbo.usp_FidaTM_Client_GetAll', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Client_GetAll;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Client_GetAll
AS
BEGIN
    SET NOCOUNT ON;
    SELECT ClientID AS ClientId, ClientName, ClientType AS ClientCode, Address,
           COALESCE(IsActive, CAST(1 AS BIT)) AS IsActive, COALESCE(CreatedDate, GETUTCDATE()) AS CreatedAt
    FROM dbo.Clients WITH (NOLOCK)
    WHERE COALESCE(IsActive, 1) = 1
    ORDER BY ClientName;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_Client_GetById', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Client_GetById;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Client_GetById
    @ClientId INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT ClientID AS ClientId, ClientName, ClientType AS ClientCode, Address, COALESCE(IsActive, CAST(1 AS BIT)) AS IsActive
    FROM dbo.Clients WITH (NOLOCK)
    WHERE ClientID = @ClientId;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_Client_Create', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Client_Create;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Client_Create
    @ClientName NVARCHAR(200),
    @ClientCode NVARCHAR(50) = NULL,
    @Address    NVARCHAR(500) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO dbo.Clients (ClientName, ClientType, Address, IsActive, CreatedDate, UpdatedDate)
    OUTPUT INSERTED.ClientID
    VALUES (@ClientName, @ClientCode, @Address, 1, GETUTCDATE(), GETUTCDATE());
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_Client_Update', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Client_Update;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Client_Update
    @ClientId   INT,
    @ClientName NVARCHAR(200),
    @ClientCode NVARCHAR(50) = NULL,
    @Address    NVARCHAR(500) = NULL,
    @IsActive   BIT = 1
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE dbo.Clients
    SET ClientName = @ClientName, ClientType = @ClientCode, Address = @Address, IsActive = @IsActive, UpdatedDate = GETUTCDATE()
    WHERE ClientID = @ClientId;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_ClientContact_GetByClient', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_ClientContact_GetByClient;
GO
CREATE PROCEDURE dbo.usp_FidaTM_ClientContact_GetByClient
    @ClientId INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT ContactId, ClientId, ContactPersonName AS FullName, Email,
           CAST(1 AS BIT) AS ReceiveSignOffEmails, CAST(1 AS BIT) AS IsActive
    FROM dbo.ClientContacts WITH (NOLOCK)
    WHERE ClientId = @ClientId
    ORDER BY ContactPersonName;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_ClientContact_Add', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_ClientContact_Add;
GO
CREATE PROCEDURE dbo.usp_FidaTM_ClientContact_Add
    @ClientId INT,
    @FullName NVARCHAR(200),
    @Email    NVARCHAR(255)
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO dbo.ClientContacts (ClientId, ContactPersonName, Email)
    OUTPUT INSERTED.ContactId
    VALUES (@ClientId, @FullName, @Email);
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_ClientContact_Delete', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_ClientContact_Delete;
GO
CREATE PROCEDURE dbo.usp_FidaTM_ClientContact_Delete
    @ContactId INT
AS
BEGIN
    SET NOCOUNT ON;
    DELETE FROM dbo.ClientContacts WHERE ContactId = @ContactId;
END;
GO

-- Holidays
IF OBJECT_ID('dbo.usp_FidaTM_Holiday_GetAll', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Holiday_GetAll;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Holiday_GetAll
AS
BEGIN
    SET NOCOUNT ON;
    SELECT HolidayId, HolidayName AS Name, HolidayDate,
           COALESCE(IsRecurring, CAST(0 AS BIT)) AS IsRecurring, COALESCE(CreatedDate, GETUTCDATE()) AS CreatedAt
    FROM dbo.Holiday WITH (NOLOCK)
    ORDER BY HolidayDate ASC;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_Holiday_Create', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Holiday_Create;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Holiday_Create
    @Name        NVARCHAR(150),
    @HolidayDate DATE,
    @IsRecurring BIT = 0
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO dbo.Holiday (HolidayName, HolidayDate, IsRecurring, CreatedDate)
    OUTPUT INSERTED.HolidayId
    VALUES (@Name, @HolidayDate, @IsRecurring, GETUTCDATE());
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_Holiday_Delete', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_Holiday_Delete;
GO
CREATE PROCEDURE dbo.usp_FidaTM_Holiday_Delete
    @HolidayId INT
AS
BEGIN
    SET NOCOUNT ON;
    DELETE FROM dbo.Holiday WHERE HolidayId = @HolidayId;
END;
GO
