-- ============================================================================
-- Tenant DB — Additive RBAC Schema (sec.*) & Stored Procedures
-- 100% NON-DESTRUCTIVE: Zero modifications to any existing dbo.* table.
-- Compatible with SQL Server 2016 RTM (13.00.1601).
-- ============================================================================

IF NOT EXISTS (SELECT 1 FROM sys.schemas WHERE name = 'sec')
    EXEC('CREATE SCHEMA sec');
GO

-- 1. Roles
IF OBJECT_ID('sec.Roles', 'U') IS NULL
BEGIN
    CREATE TABLE sec.Roles (
        RoleId      INT IDENTITY(1,1) PRIMARY KEY,
        RoleName    VARCHAR(50)   NOT NULL UNIQUE,
        Description NVARCHAR(250) NULL,
        IsSystem    BIT           NOT NULL DEFAULT 1,
        CreatedAt   DATETIME2(3)  NOT NULL DEFAULT SYSUTCDATETIME()
    );
END;
GO

IF NOT EXISTS (SELECT 1 FROM sec.Roles WHERE RoleName = 'SuperAdmin')
    INSERT INTO sec.Roles (RoleName, Description) VALUES
        ('SuperAdmin',    N'Full cross-tenant & system administration'),
        ('Admin',         N'Full tenant administration and user rights management'),
        ('ProjectMaster', N'Manages own projects, subtasks, templates, and clients'),
        ('Staff',         N'Works on assigned subtasks, logs time, Gantt, and todos'),
        ('ClientViewer',  N'Read-only access and client sign-off comments');
GO

-- 2. Permissions Catalog
IF OBJECT_ID('sec.Permissions', 'U') IS NULL
BEGIN
    CREATE TABLE sec.Permissions (
        PermissionId   INT IDENTITY(1,1) PRIMARY KEY,
        PermissionCode VARCHAR(100)  NOT NULL UNIQUE,
        Module         VARCHAR(50)   NOT NULL,
        DisplayName    NVARCHAR(150) NOT NULL,
        Description    NVARCHAR(300) NULL
    );
END;
GO

;WITH SeedPerms(PermissionCode, Module, DisplayName, Description) AS (
    SELECT 'projects.view',           'Projects',  N'View Projects',            N'View visible projects on dashboard' UNION ALL
    SELECT 'projects.view_hidden',    'Projects',  N'View Hidden Projects',     N'View projects marked hidden from general users' UNION ALL
    SELECT 'projects.create',         'Projects',  N'Create Projects',          N'Create new projects' UNION ALL
    SELECT 'projects.edit',           'Projects',  N'Edit Projects',            N'Edit project details and status' UNION ALL
    SELECT 'projects.delete',         'Projects',  N'Delete Projects',          N'Archive or soft-delete projects' UNION ALL
    SELECT 'projects.signoff',        'Projects',  N'FIDA Sign-Off',            N'Update company comment and FIDA success status' UNION ALL
    SELECT 'projects.export',         'Projects',  N'Export Excel/CSV',         N'Export project subtasks to spreadsheet' UNION ALL
    SELECT 'subtasks.view',           'Subtasks',  N'View Subtasks',            N'View subtasks and project hierarchy' UNION ALL
    SELECT 'subtasks.create',         'Subtasks',  N'Create Subtasks',          N'Add new subtasks and child subtasks' UNION ALL
    SELECT 'subtasks.edit',           'Subtasks',  N'Edit Subtasks',            N'Edit subtask properties and descriptions' UNION ALL
    SELECT 'subtasks.delete',         'Subtasks',  N'Delete Subtasks',          N'Delete subtasks' UNION ALL
    SELECT 'subtasks.assign',         'Subtasks',  N'Assign Users',             N'Assign or unassign team members' UNION ALL
    SELECT 'subtasks.progress',       'Subtasks',  N'Update Progress',          N'Update subtask completion percentage' UNION ALL
    SELECT 'gantt.view',              'Gantt',     N'View Gantt Chart',         N'View Gantt timeline and Critical Path' UNION ALL
    SELECT 'gantt.edit_schedule',     'Gantt',     N'Adjust Gantt Schedule',    N'Drag/resize dates and edit date/time' UNION ALL
    SELECT 'gantt.dependencies',      'Gantt',     N'Manage Dependencies',      N'Connect or remove subtask dependency links' UNION ALL
    SELECT 'worklogs.log',            'Worklogs',  N'Log Work Time',            N'Start/stop live time tracker and log hours' UNION ALL
    SELECT 'comments.post',           'Comments',  N'Post Comments',            N'Add comments to projects and subtasks' UNION ALL
    SELECT 'templates.view',          'Templates', N'View Templates',           N'Browse project template library' UNION ALL
    SELECT 'templates.manage',        'Templates', N'Manage Templates',         N'Create, edit, and delete project templates' UNION ALL
    SELECT 'clients.view',            'Clients',   N'View Clients',             N'View client list and contacts' UNION ALL
    SELECT 'clients.manage',          'Clients',   N'Manage Clients & Contacts',N'Add/edit clients and sign-off contacts' UNION ALL
    SELECT 'documents.view',          'Documents', N'View & Download Docs',     N'View and download project documents' UNION ALL
    SELECT 'documents.upload',        'Documents', N'Upload Documents',         N'Upload new PDF/image/office documents' UNION ALL
    SELECT 'documents.delete',        'Documents', N'Delete Documents',         N'Delete uploaded documents' UNION ALL
    SELECT 'holidays.manage',         'Holidays',  N'Manage Holidays',          N'Add or remove company holidays' UNION ALL
    SELECT 'admin.task_matrix',       'Admin',     N'View Task Matrix',         N'Access Admin Task Matrix overview' UNION ALL
    SELECT 'admin.users_manage',      'Admin',     N'Manage Users',             N'Create and manage user accounts' UNION ALL
    SELECT 'admin.rights_manage',     'Admin',     N'Manage User Rights',       N'Configure role permissions and user overrides' UNION ALL
    SELECT 'admin.audit_view',        'Admin',     N'View Audit Logs',          N'Inspect security and activity audit trail' UNION ALL
    SELECT 'admin.tenants_manage',    'Admin',     N'Manage Client Tenants',    N'Register and configure client tenant DBs'
)
INSERT INTO sec.Permissions (PermissionCode, Module, DisplayName, Description)
SELECT s.PermissionCode, s.Module, s.DisplayName, s.Description
FROM SeedPerms s
WHERE NOT EXISTS (SELECT 1 FROM sec.Permissions p WHERE p.PermissionCode = s.PermissionCode);
GO

-- 3. Role -> Permission mapping
IF OBJECT_ID('sec.RolePermissions', 'U') IS NULL
BEGIN
    CREATE TABLE sec.RolePermissions (
        RoleId       INT NOT NULL FOREIGN KEY REFERENCES sec.Roles(RoleId) ON DELETE CASCADE,
        PermissionId INT NOT NULL FOREIGN KEY REFERENCES sec.Permissions(PermissionId) ON DELETE CASCADE,
        CONSTRAINT PK_sec_RolePermissions PRIMARY KEY (RoleId, PermissionId)
    );
END;
GO

-- 4. Per-User Override mapping (ALLOW / DENY — DENY wins over Role ALLOW)
IF OBJECT_ID('sec.UserPermissions', 'U') IS NULL
BEGIN
    CREATE TABLE sec.UserPermissions (
        UserId       INT          NOT NULL,
        PermissionId INT          NOT NULL FOREIGN KEY REFERENCES sec.Permissions(PermissionId) ON DELETE CASCADE,
        Effect       VARCHAR(10)  NOT NULL CONSTRAINT CK_sec_UserPerm_Effect CHECK (Effect IN ('ALLOW', 'DENY')),
        UpdatedBy    INT          NULL,
        UpdatedAt    DATETIME2(3) NOT NULL DEFAULT SYSUTCDATETIME(),
        CONSTRAINT PK_sec_UserPermissions PRIMARY KEY (UserId, PermissionId)
    );
    CREATE INDEX IX_sec_UserPermissions_UserId ON sec.UserPermissions (UserId);
END;
GO

-- Seed default RolePermissions only if empty
IF NOT EXISTS (SELECT 1 FROM sec.RolePermissions)
BEGIN
    -- SuperAdmin: ALL permissions
    INSERT INTO sec.RolePermissions (RoleId, PermissionId)
    SELECT r.RoleId, p.PermissionId FROM sec.Roles r CROSS JOIN sec.Permissions p WHERE r.RoleName = 'SuperAdmin';

    -- Admin: ALL except cross-tenant management
    INSERT INTO sec.RolePermissions (RoleId, PermissionId)
    SELECT r.RoleId, p.PermissionId FROM sec.Roles r CROSS JOIN sec.Permissions p
    WHERE r.RoleName = 'Admin' AND p.PermissionCode <> 'admin.tenants_manage';

    -- ProjectMaster
    INSERT INTO sec.RolePermissions (RoleId, PermissionId)
    SELECT r.RoleId, p.PermissionId FROM sec.Roles r CROSS JOIN sec.Permissions p
    WHERE r.RoleName = 'ProjectMaster' AND p.PermissionCode IN (
        'projects.view','projects.create','projects.edit','projects.delete','projects.signoff','projects.export',
        'subtasks.view','subtasks.create','subtasks.edit','subtasks.delete','subtasks.assign','subtasks.progress',
        'gantt.view','gantt.edit_schedule','gantt.dependencies','worklogs.log','comments.post',
        'templates.view','templates.manage','clients.view','clients.manage','documents.view','documents.upload','documents.delete','admin.task_matrix'
    );

    -- Staff
    INSERT INTO sec.RolePermissions (RoleId, PermissionId)
    SELECT r.RoleId, p.PermissionId FROM sec.Roles r CROSS JOIN sec.Permissions p
    WHERE r.RoleName = 'Staff' AND p.PermissionCode IN (
        'projects.view','projects.export','subtasks.view','subtasks.create','subtasks.edit','subtasks.progress',
        'gantt.view','gantt.edit_schedule','gantt.dependencies','worklogs.log','comments.post',
        'templates.view','clients.view','documents.view','documents.upload','admin.task_matrix'
    );

    -- ClientViewer
    INSERT INTO sec.RolePermissions (RoleId, PermissionId)
    SELECT r.RoleId, p.PermissionId FROM sec.Roles r CROSS JOIN sec.Permissions p
    WHERE r.RoleName = 'ClientViewer' AND p.PermissionCode IN (
        'projects.view','projects.signoff','subtasks.view','gantt.view','comments.post','documents.view'
    );
END;
GO

-- ============================================================================
-- RBAC Stored Procedures (sec.usp_*)
-- ============================================================================

IF OBJECT_ID('sec.usp_GetEffectivePermissionsByUser', 'P') IS NOT NULL DROP PROCEDURE sec.usp_GetEffectivePermissionsByUser;
GO
CREATE PROCEDURE sec.usp_GetEffectivePermissionsByUser
    @UserId INT
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @RoleName VARCHAR(50);
    SELECT @RoleName = CASE
        WHEN IsSuper = 1 THEN 'SuperAdmin'
        WHEN PermissionLevel = 1 THEN 'Admin'
        WHEN PermissionLevel = 2 THEN 'ProjectMaster'
        ELSE 'Staff'
    END
    FROM dbo.UserReg WITH (NOLOCK)
    WHERE UserRegId = @UserId;

    IF @RoleName IS NULL RETURN;

    -- Effective = (Role Permissions UNION Explicit User ALLOW) EXCEPT Explicit User DENY
    SELECT DISTINCT p.PermissionCode
    FROM sec.Permissions p WITH (NOLOCK)
    LEFT JOIN sec.RolePermissions rp WITH (NOLOCK)
        ON rp.PermissionId = p.PermissionId
        AND rp.RoleId = (SELECT RoleId FROM sec.Roles WITH (NOLOCK) WHERE RoleName = @RoleName)
    LEFT JOIN sec.UserPermissions up WITH (NOLOCK)
        ON up.PermissionId = p.PermissionId AND up.UserId = @UserId
    WHERE (rp.PermissionId IS NOT NULL OR up.Effect = 'ALLOW')
      AND COALESCE(up.Effect, '') <> 'DENY'
    ORDER BY p.PermissionCode;
END;
GO

IF OBJECT_ID('sec.usp_GetAllPermissions', 'P') IS NOT NULL DROP PROCEDURE sec.usp_GetAllPermissions;
GO
CREATE PROCEDURE sec.usp_GetAllPermissions
AS
BEGIN
    SET NOCOUNT ON;
    SELECT PermissionId, PermissionCode, Module, DisplayName, Description
    FROM sec.Permissions WITH (NOLOCK)
    ORDER BY Module, PermissionId;
END;
GO

IF OBJECT_ID('sec.usp_GetAllRoles', 'P') IS NOT NULL DROP PROCEDURE sec.usp_GetAllRoles;
GO
CREATE PROCEDURE sec.usp_GetAllRoles
AS
BEGIN
    SET NOCOUNT ON;
    SELECT RoleId, RoleName, Description, IsSystem
    FROM sec.Roles WITH (NOLOCK)
    ORDER BY RoleId;
END;
GO

IF OBJECT_ID('sec.usp_GetRolePermissionLinks', 'P') IS NOT NULL DROP PROCEDURE sec.usp_GetRolePermissionLinks;
GO
CREATE PROCEDURE sec.usp_GetRolePermissionLinks
AS
BEGIN
    SET NOCOUNT ON;
    SELECT rp.RoleId, p.PermissionCode
    FROM sec.RolePermissions rp WITH (NOLOCK)
    INNER JOIN sec.Permissions p WITH (NOLOCK) ON p.PermissionId = rp.PermissionId;
END;
GO

IF OBJECT_ID('sec.usp_ReplaceRolePermissions', 'P') IS NOT NULL DROP PROCEDURE sec.usp_ReplaceRolePermissions;
GO
CREATE PROCEDURE sec.usp_ReplaceRolePermissions
    @RoleId             INT,
    @PermissionCodesCsv VARCHAR(MAX) = ''
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRAN;
    DELETE FROM sec.RolePermissions WHERE RoleId = @RoleId;
    IF LEN(LTRIM(RTRIM(COALESCE(@PermissionCodesCsv, '')))) > 0
    BEGIN
        INSERT INTO sec.RolePermissions (RoleId, PermissionId)
        SELECT DISTINCT @RoleId, p.PermissionId
        FROM STRING_SPLIT(@PermissionCodesCsv, ',') s
        INNER JOIN sec.Permissions p ON p.PermissionCode = LTRIM(RTRIM(s.value));
    END;
    COMMIT TRAN;
END;
GO

IF OBJECT_ID('sec.usp_GetUserOverrides', 'P') IS NOT NULL DROP PROCEDURE sec.usp_GetUserOverrides;
GO
CREATE PROCEDURE sec.usp_GetUserOverrides
    @UserId INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT up.UserId, p.PermissionCode, up.Effect, up.UpdatedBy, up.UpdatedAt
    FROM sec.UserPermissions up WITH (NOLOCK)
    INNER JOIN sec.Permissions p WITH (NOLOCK) ON p.PermissionId = up.PermissionId
    WHERE up.UserId = @UserId;
END;
GO

IF OBJECT_ID('sec.usp_UpsertUserOverride', 'P') IS NOT NULL DROP PROCEDURE sec.usp_UpsertUserOverride;
GO
CREATE PROCEDURE sec.usp_UpsertUserOverride
    @UserId         INT,
    @PermissionCode VARCHAR(100),
    @Effect         VARCHAR(10), -- 'ALLOW', 'DENY', or 'INHERIT' (removes override)
    @UpdatedBy      INT
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @PermId INT = (SELECT PermissionId FROM sec.Permissions WHERE PermissionCode = @PermissionCode);
    IF @PermId IS NULL RETURN;

    IF UPPER(@Effect) = 'INHERIT'
    BEGIN
        DELETE FROM sec.UserPermissions WHERE UserId = @UserId AND PermissionId = @PermId;
        RETURN;
    END;

    IF EXISTS (SELECT 1 FROM sec.UserPermissions WHERE UserId = @UserId AND PermissionId = @PermId)
    BEGIN
        UPDATE sec.UserPermissions
        SET Effect = UPPER(@Effect), UpdatedBy = @UpdatedBy, UpdatedAt = SYSUTCDATETIME()
        WHERE UserId = @UserId AND PermissionId = @PermId;
    END
    ELSE
    BEGIN
        INSERT INTO sec.UserPermissions (UserId, PermissionId, Effect, UpdatedBy)
        VALUES (@UserId, @PermId, UPPER(@Effect), @UpdatedBy);
    END;
END;
GO
