-- ============================================================================
-- Tenant Database Core Schema (Idempotent IF NOT EXISTS)
-- Compatible with existing TaskManagerLive DB and fresh per-client tenant DBs.
-- ============================================================================

-- 1. Lookups: Roles, Priorities, Statuses, Units
IF OBJECT_ID('dbo.Roles', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Roles (
        RoleId      INT IDENTITY(1,1) PRIMARY KEY,
        RoleName    VARCHAR(50) NOT NULL UNIQUE,
        Description NVARCHAR(250) NULL
    );
    INSERT INTO dbo.Roles (RoleName, Description) VALUES
        ('SuperAdmin',    N'Cross-tenant system administrator'),
        ('Admin',         N'Full tenant administrator'),
        ('ProjectMaster', N'Manages own projects, subtasks, and templates'),
        ('Staff',         N'Works on assigned subtasks, logs time, personal todos'),
        ('ClientViewer',  N'Read-only access and client sign-off comments');
END;
GO

IF OBJECT_ID('dbo.Priorities', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Priorities (
        PriorityId   INT IDENTITY(1,1) PRIMARY KEY,
        PriorityName VARCHAR(30) NOT NULL UNIQUE,
        SortOrder    INT NOT NULL DEFAULT 1
    );
    INSERT INTO dbo.Priorities (PriorityName, SortOrder) VALUES
        ('Low', 1), ('Medium', 2), ('High', 3);
END;
GO

IF OBJECT_ID('dbo.Statuses', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Statuses (
        StatusId   INT IDENTITY(1,1) PRIMARY KEY,
        StatusName VARCHAR(50) NOT NULL UNIQUE,
        SortOrder  INT NOT NULL DEFAULT 1
    );
    INSERT INTO dbo.Statuses (StatusName, SortOrder) VALUES
        ('Todo', 1), ('In Progress', 2), ('Done', 3), ('Hold', 4), ('Cancelled', 5);
END;
GO

IF OBJECT_ID('dbo.Units', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Units (
        UnitId   INT IDENTITY(1,1) PRIMARY KEY,
        UnitName NVARCHAR(50) NOT NULL UNIQUE
    );
    INSERT INTO dbo.Units (UnitName) VALUES (N'pcs'), (N'Rs'), (N'Manpower');
END;
GO

-- 2. Users
IF OBJECT_ID('dbo.Users', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Users (
        UserId              INT IDENTITY(1,1) PRIMARY KEY,
        Username            NVARCHAR(100) NOT NULL UNIQUE,
        FullName            NVARCHAR(200) NOT NULL,
        Email               NVARCHAR(255) NOT NULL UNIQUE,
        PasswordHash        NVARCHAR(255) NOT NULL,
        RoleName            VARCHAR(50)   NOT NULL DEFAULT 'Staff',
        AvatarUrl           NVARCHAR(500) NULL,
        ThemePreference     VARCHAR(20)   NOT NULL DEFAULT 'light',
        IsActive            BIT           NOT NULL DEFAULT 1,
        FailedLoginAttempts INT           NOT NULL DEFAULT 0,
        LockedUntil         DATETIME2(3)  NULL,
        CreatedAt           DATETIME2(3)  NOT NULL DEFAULT SYSUTCDATETIME(),
        UpdatedAt           DATETIME2(3)  NOT NULL DEFAULT SYSUTCDATETIME()
    );
END;
GO

-- 3. End-Clients & Client Contacts (for FIDA Success Sign-off Emails)
IF OBJECT_ID('dbo.Clients', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Clients (
        ClientId    INT IDENTITY(1,1) PRIMARY KEY,
        ClientName  NVARCHAR(200) NOT NULL,
        ClientCode  VARCHAR(50)   NULL,
        Email       NVARCHAR(255) NULL,
        Phone       NVARCHAR(50)  NULL,
        Address     NVARCHAR(500) NULL,
        IsActive    BIT           NOT NULL DEFAULT 1,
        CreatedAt   DATETIME2(3)  NOT NULL DEFAULT SYSUTCDATETIME(),
        UpdatedAt   DATETIME2(3)  NOT NULL DEFAULT SYSUTCDATETIME()
    );
END;
GO

IF OBJECT_ID('dbo.ClientContacts', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.ClientContacts (
        ContactId            INT IDENTITY(1,1) PRIMARY KEY,
        ClientId             INT           NOT NULL FOREIGN KEY REFERENCES dbo.Clients(ClientId),
        FullName             NVARCHAR(200) NOT NULL,
        Email                NVARCHAR(255) NOT NULL,
        Phone                NVARCHAR(50)  NULL,
        Designation          NVARCHAR(100) NULL,
        ReceiveSignOffEmails BIT           NOT NULL DEFAULT 1,
        IsActive             BIT           NOT NULL DEFAULT 1,
        CreatedAt            DATETIME2(3)  NOT NULL DEFAULT SYSUTCDATETIME()
    );
END;
GO

-- 4. Projects (Tasks_v2)
IF OBJECT_ID('dbo.Tasks_v2', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Tasks_v2 (
        TaskId          INT IDENTITY(1,1) PRIMARY KEY,
        TaskName        NVARCHAR(300) NOT NULL,
        TaskMasterId    INT           NOT NULL FOREIGN KEY REFERENCES dbo.Users(UserId),
        ClientId        INT           NULL FOREIGN KEY REFERENCES dbo.Clients(ClientId),
        PriorityId      INT           NOT NULL DEFAULT 2 FOREIGN KEY REFERENCES dbo.Priorities(PriorityId),
        StatusId        INT           NOT NULL DEFAULT 1 FOREIGN KEY REFERENCES dbo.Statuses(StatusId),
        StartDate       DATETIME2(3)  NOT NULL,
        EndDate         DATETIME2(3)  NOT NULL,
        Description     NVARCHAR(MAX) NULL,
        RichDescription NVARCHAR(MAX) NULL,
        IsVisible       BIT           NOT NULL DEFAULT 1,
        CompanyComment  NVARCHAR(MAX) NULL,
        IsFidaSuccess   BIT           NOT NULL DEFAULT 0,
        SuccessUpdatedAt DATETIME2(3) NULL,
        IsDeleted       BIT           NOT NULL DEFAULT 0,
        CreatedAt       DATETIME2(3)  NOT NULL DEFAULT SYSUTCDATETIME(),
        UpdatedAt       DATETIME2(3)  NOT NULL DEFAULT SYSUTCDATETIME()
    );
    CREATE INDEX IX_Tasks_v2_Status_Client ON dbo.Tasks_v2 (StatusId, ClientId, IsDeleted);
    CREATE INDEX IX_Tasks_v2_Master ON dbo.Tasks_v2 (TaskMasterId, IsDeleted);
END;
GO

-- 5. Hierarchical Subtasks, Assignees & Dependencies
IF OBJECT_ID('dbo.Subtasks_v2', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Subtasks_v2 (
        SubTaskId            INT IDENTITY(1,1) PRIMARY KEY,
        TaskId               INT            NOT NULL FOREIGN KEY REFERENCES dbo.Tasks_v2(TaskId),
        ParentSubTaskId      INT            NULL FOREIGN KEY REFERENCES dbo.Subtasks_v2(SubTaskId),
        SubTaskName          NVARCHAR(300)  NOT NULL,
        PriorityId           INT            NOT NULL DEFAULT 2 FOREIGN KEY REFERENCES dbo.Priorities(PriorityId),
        DeveloperPriorityId  INT            NULL FOREIGN KEY REFERENCES dbo.Priorities(PriorityId),
        StatusId             INT            NOT NULL DEFAULT 1 FOREIGN KEY REFERENCES dbo.Statuses(StatusId),
        UnitId               INT            NULL FOREIGN KEY REFERENCES dbo.Units(UnitId),
        IsBudgeted           BIT            NOT NULL DEFAULT 0,
        BudgetValue          DECIMAL(18,2)  NULL,
        AchievedValue        DECIMAL(18,2)  NULL,
        WeightageValue       DECIMAL(9,2)   NOT NULL DEFAULT 1,
        CompletionPercentage INT            NOT NULL DEFAULT 0,
        IsComplete           BIT            NOT NULL DEFAULT 0,
        StartDate            DATETIME2(3)   NOT NULL,
        EndDate              DATETIME2(3)   NOT NULL,
        ActualStartDate      DATETIME2(3)   NULL,
        ActualEndDate        DATETIME2(3)   NULL,
        Description          NVARCHAR(MAX)  NULL,
        RichDescription      NVARCHAR(MAX)  NULL,
        ImageUrl             NVARCHAR(500)  NULL,
        SortOrder            INT            NOT NULL DEFAULT 0,
        IsDeleted            BIT            NOT NULL DEFAULT 0,
        CreatedAt            DATETIME2(3)   NOT NULL DEFAULT SYSUTCDATETIME(),
        UpdatedAt            DATETIME2(3)   NOT NULL DEFAULT SYSUTCDATETIME()
    );
    CREATE INDEX IX_Subtasks_v2_TaskId ON dbo.Subtasks_v2 (TaskId, ParentSubTaskId, SortOrder);
END;
GO

IF OBJECT_ID('dbo.SubtaskAssignees', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.SubtaskAssignees (
        SubTaskId  INT NOT NULL FOREIGN KEY REFERENCES dbo.Subtasks_v2(SubTaskId),
        UserId     INT NOT NULL FOREIGN KEY REFERENCES dbo.Users(UserId),
        AssignedAt DATETIME2(3) NOT NULL DEFAULT SYSUTCDATETIME(),
        CONSTRAINT PK_SubtaskAssignees PRIMARY KEY (SubTaskId, UserId)
    );
END;
GO

IF OBJECT_ID('dbo.SubtaskDependencies', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.SubtaskDependencies (
        DependencyId       INT IDENTITY(1,1) PRIMARY KEY,
        SubTaskId          INT NOT NULL FOREIGN KEY REFERENCES dbo.Subtasks_v2(SubTaskId),
        DependsOnSubTaskId INT NOT NULL FOREIGN KEY REFERENCES dbo.Subtasks_v2(SubTaskId),
        DependencyType     VARCHAR(10) NOT NULL DEFAULT 'FS', -- FS, SS, FF, SF
        LagDays            INT NOT NULL DEFAULT 0,
        CONSTRAINT UQ_SubtaskDependencies UNIQUE (SubTaskId, DependsOnSubTaskId),
        CONSTRAINT CK_SubtaskDependencies_NoSelf CHECK (SubTaskId <> DependsOnSubTaskId)
    );
END;
GO

-- 6. Time Tracker (WorkLogs) & Milestones
IF OBJECT_ID('dbo.WorkLogs', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.WorkLogs (
        WorkLogId       INT IDENTITY(1,1) PRIMARY KEY,
        SubTaskId       INT NOT NULL FOREIGN KEY REFERENCES dbo.Subtasks_v2(SubTaskId),
        UserId          INT NOT NULL FOREIGN KEY REFERENCES dbo.Users(UserId),
        StartTime       DATETIME2(3) NOT NULL,
        EndTime         DATETIME2(3) NULL,
        DurationSeconds INT          NULL,
        Notes           NVARCHAR(500) NULL,
        CreatedAt       DATETIME2(3) NOT NULL DEFAULT SYSUTCDATETIME()
    );
    CREATE INDEX IX_WorkLogs_SubTask_User ON dbo.WorkLogs (SubTaskId, UserId);
END;
GO

IF OBJECT_ID('dbo.Milestones', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Milestones (
        MilestoneId INT IDENTITY(1,1) PRIMARY KEY,
        TaskId      INT NOT NULL FOREIGN KEY REFERENCES dbo.Tasks_v2(TaskId),
        SubTaskId   INT NULL FOREIGN KEY REFERENCES dbo.Subtasks_v2(SubTaskId),
        Title       NVARCHAR(250) NOT NULL,
        Description NVARCHAR(MAX) NULL,
        DueDate     DATETIME2(3)  NOT NULL,
        IsCompleted BIT           NOT NULL DEFAULT 0,
        CompletedAt DATETIME2(3)  NULL,
        CreatedBy   INT           NOT NULL FOREIGN KEY REFERENCES dbo.Users(UserId),
        CreatedAt   DATETIME2(3)  NOT NULL DEFAULT SYSUTCDATETIME()
    );
END;
GO

-- 7. Comments & Documents
IF OBJECT_ID('dbo.TaskComments', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.TaskComments (
        CommentId       INT IDENTITY(1,1) PRIMARY KEY,
        TaskId          INT NULL FOREIGN KEY REFERENCES dbo.Tasks_v2(TaskId),
        SubTaskId       INT NULL FOREIGN KEY REFERENCES dbo.Subtasks_v2(SubTaskId),
        UserId          INT NOT NULL FOREIGN KEY REFERENCES dbo.Users(UserId),
        BodyHtml        NVARCHAR(MAX) NOT NULL,
        IsClientComment BIT           NOT NULL DEFAULT 0,
        AttachmentsJson NVARCHAR(MAX) NULL,
        CreatedAt       DATETIME2(3)  NOT NULL DEFAULT SYSUTCDATETIME()
    );
END;
GO

IF OBJECT_ID('dbo.Documents', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Documents (
        DocumentId   INT IDENTITY(1,1) PRIMARY KEY,
        TaskId       INT NULL FOREIGN KEY REFERENCES dbo.Tasks_v2(TaskId),
        SubTaskId    INT NULL FOREIGN KEY REFERENCES dbo.Subtasks_v2(SubTaskId),
        OriginalName NVARCHAR(300) NOT NULL,
        StoredName   NVARCHAR(300) NOT NULL,
        MimeType     VARCHAR(150)  NOT NULL,
        SizeBytes    BIGINT        NOT NULL,
        UploadedBy   INT           NOT NULL FOREIGN KEY REFERENCES dbo.Users(UserId),
        CreatedAt    DATETIME2(3)  NOT NULL DEFAULT SYSUTCDATETIME()
    );
END;
GO

-- 8. Templates, Holidays & Personal To-Dos
IF OBJECT_ID('dbo.ProjectTemplates', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.ProjectTemplates (
        TemplateId             INT IDENTITY(1,1) PRIMARY KEY,
        TemplateName           NVARCHAR(200) NOT NULL,
        Section                NVARCHAR(150) NOT NULL,
        TimeRange              NVARCHAR(100) NOT NULL,
        Description            NVARCHAR(MAX) NULL,
        ExcludedHolidayIdsJson NVARCHAR(MAX) NULL,
        StructureJson          NVARCHAR(MAX) NOT NULL, -- Nested Tasks & Subtasks with Est Days/Hours
        CreatedBy              INT           NOT NULL FOREIGN KEY REFERENCES dbo.Users(UserId),
        CreatedAt              DATETIME2(3)  NOT NULL DEFAULT SYSUTCDATETIME(),
        UpdatedAt              DATETIME2(3)  NOT NULL DEFAULT SYSUTCDATETIME()
    );
END;
GO

IF OBJECT_ID('dbo.Holidays', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Holidays (
        HolidayId   INT IDENTITY(1,1) PRIMARY KEY,
        Name        NVARCHAR(150) NOT NULL,
        HolidayDate DATE          NOT NULL,
        IsRecurring BIT           NOT NULL DEFAULT 0,
        CreatedAt   DATETIME2(3)  NOT NULL DEFAULT SYSUTCDATETIME()
    );
END;
GO

IF OBJECT_ID('dbo.Todos', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Todos (
        TodoId    INT IDENTITY(1,1) PRIMARY KEY,
        UserId    INT           NOT NULL FOREIGN KEY REFERENCES dbo.Users(UserId),
        Title     NVARCHAR(300) NOT NULL,
        Priority  VARCHAR(20)   NOT NULL DEFAULT 'Medium',
        Status    VARCHAR(30)   NOT NULL DEFAULT 'Pending',
        DueDate   DATE          NULL,
        CreatedAt DATETIME2(3)  NOT NULL DEFAULT SYSUTCDATETIME(),
        UpdatedAt DATETIME2(3)  NOT NULL DEFAULT SYSUTCDATETIME()
    );
    CREATE INDEX IX_Todos_User_Status ON dbo.Todos (UserId, Status);
END;
GO
