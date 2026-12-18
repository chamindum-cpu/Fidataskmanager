-- ============================================================================
-- Tenant DB — Users, Auth & Refresh Token Stored Procedures
-- ============================================================================

IF OBJECT_ID('dbo.usp_FidaTM_User_GetById', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_User_GetById;
GO
CREATE PROCEDURE dbo.usp_FidaTM_User_GetById
    @UserId INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT UserRegId AS UserId,
           loginName AS Username,
           COALESCE(UserRegName, loginName) AS FullName,
           COALESCE(Email, '') AS Email,
           Password AS PasswordHash,
           CASE WHEN IsSuper = 1 THEN 'SuperAdmin' WHEN PermissionLevel = 1 THEN 'Admin' WHEN PermissionLevel = 2 THEN 'ProjectMaster' ELSE 'Staff' END AS RoleName,
           ProfilePicture AS AvatarUrl,
           COALESCE(theme, 'light') AS ThemePreference,
           CAST(1 AS BIT) AS IsActive,
           COALESCE(FailedLoginAttempts, 0) AS FailedLoginAttempts,
           LockedUntil
    FROM dbo.UserReg WITH (NOLOCK)
    WHERE UserRegId = @UserId;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_User_GetByUsernameOrEmail', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_User_GetByUsernameOrEmail;
GO
CREATE PROCEDURE dbo.usp_FidaTM_User_GetByUsernameOrEmail
    @Identifier NVARCHAR(255)
AS
BEGIN
    SET NOCOUNT ON;
    SELECT TOP 1
           UserRegId AS UserId,
           loginName AS Username,
           COALESCE(UserRegName, loginName) AS FullName,
           COALESCE(Email, '') AS Email,
           Password AS PasswordHash,
           CASE WHEN IsSuper = 1 THEN 'SuperAdmin' WHEN PermissionLevel = 1 THEN 'Admin' WHEN PermissionLevel = 2 THEN 'ProjectMaster' ELSE 'Staff' END AS RoleName,
           ProfilePicture AS AvatarUrl,
           COALESCE(theme, 'light') AS ThemePreference,
           CAST(1 AS BIT) AS IsActive,
           COALESCE(FailedLoginAttempts, 0) AS FailedLoginAttempts,
           LockedUntil
    FROM dbo.UserReg WITH (NOLOCK)
    WHERE loginName = @Identifier OR Email = @Identifier;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_User_GetAll', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_User_GetAll;
GO
CREATE PROCEDURE dbo.usp_FidaTM_User_GetAll
AS
BEGIN
    SET NOCOUNT ON;
    SELECT UserRegId AS UserId,
           loginName AS Username,
           COALESCE(UserRegName, loginName) AS FullName,
           COALESCE(Email, '') AS Email,
           CASE WHEN IsSuper = 1 THEN 'SuperAdmin' WHEN PermissionLevel = 1 THEN 'Admin' WHEN PermissionLevel = 2 THEN 'ProjectMaster' ELSE 'Staff' END AS RoleName,
           ProfilePicture AS AvatarUrl,
           COALESCE(theme, 'light') AS ThemePreference,
           CAST(1 AS BIT) AS IsActive
    FROM dbo.UserReg WITH (NOLOCK)
    ORDER BY UserRegName;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_User_Create', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_User_Create;
GO
CREATE PROCEDURE dbo.usp_FidaTM_User_Create
    @Username        NVARCHAR(100),
    @FullName        NVARCHAR(200),
    @Email           NVARCHAR(255),
    @PasswordHash    NVARCHAR(255),
    @IsSuper         BIT,
    @PermissionLevel INT,
    @AvatarUrl       NVARCHAR(500) = NULL,
    @ThemePreference VARCHAR(20) = 'light'
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO dbo.UserReg (loginName, UserRegName, Email, Password, IsSuper, PermissionLevel, ProfilePicture, theme, IsInternal)
    OUTPUT INSERTED.UserRegId
    VALUES (@Username, @FullName, @Email, @PasswordHash, @IsSuper, @PermissionLevel, @AvatarUrl, @ThemePreference, 1);
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_User_Update', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_User_Update;
GO
CREATE PROCEDURE dbo.usp_FidaTM_User_Update
    @UserId          INT,
    @FullName        NVARCHAR(200),
    @Email           NVARCHAR(255),
    @IsSuper         BIT,
    @PermissionLevel INT,
    @AvatarUrl       NVARCHAR(500) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE dbo.UserReg
    SET UserRegName = @FullName,
        Email = @Email,
        IsSuper = @IsSuper,
        PermissionLevel = @PermissionLevel,
        ProfilePicture = @AvatarUrl
    WHERE UserRegId = @UserId;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_User_UpdateLoginSecurity', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_User_UpdateLoginSecurity;
GO
CREATE PROCEDURE dbo.usp_FidaTM_User_UpdateLoginSecurity
    @UserId              INT,
    @FailedLoginAttempts INT,
    @LockedUntil         DATETIME2(3) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE dbo.UserReg
    SET FailedLoginAttempts = @FailedLoginAttempts,
        LockedUntil = @LockedUntil
    WHERE UserRegId = @UserId;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_User_UpdatePassword', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_User_UpdatePassword;
GO
CREATE PROCEDURE dbo.usp_FidaTM_User_UpdatePassword
    @UserId       INT,
    @PasswordHash NVARCHAR(255)
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE dbo.UserReg
    SET Password = @PasswordHash,
        FailedLoginAttempts = 0,
        LockedUntil = NULL
    WHERE UserRegId = @UserId;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_User_UpdateTheme', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_User_UpdateTheme;
GO
CREATE PROCEDURE dbo.usp_FidaTM_User_UpdateTheme
    @UserId INT,
    @Theme  VARCHAR(20)
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE dbo.UserReg SET theme = @Theme WHERE UserRegId = @UserId;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_RefreshToken_Save', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_RefreshToken_Save;
GO
CREATE PROCEDURE dbo.usp_FidaTM_RefreshToken_Save
    @UserId    INT,
    @TokenHash VARCHAR(128),
    @ExpiresAt DATETIME2(3),
    @IpAddress VARCHAR(64) = NULL,
    @UserAgent NVARCHAR(300) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO dbo.RefreshTokens (UserId, TokenHash, ExpiresAt, IpAddress, UserAgent)
    VALUES (@UserId, @TokenHash, @ExpiresAt, @IpAddress, @UserAgent);
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_RefreshToken_GetByHash', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_RefreshToken_GetByHash;
GO
CREATE PROCEDURE dbo.usp_FidaTM_RefreshToken_GetByHash
    @TokenHash VARCHAR(128)
AS
BEGIN
    SET NOCOUNT ON;
    SELECT RefreshTokenId, UserId, TokenHash, ExpiresAt, RevokedAt, ReplacedByHash, IpAddress, UserAgent, CreatedAt
    FROM dbo.RefreshTokens WITH (NOLOCK)
    WHERE TokenHash = @TokenHash;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_RefreshToken_Revoke', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_RefreshToken_Revoke;
GO
CREATE PROCEDURE dbo.usp_FidaTM_RefreshToken_Revoke
    @TokenHash      VARCHAR(128),
    @ReplacedByHash VARCHAR(128) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE dbo.RefreshTokens
    SET RevokedAt = SYSUTCDATETIME(),
        ReplacedByHash = @ReplacedByHash
    WHERE TokenHash = @TokenHash;
END;
GO

IF OBJECT_ID('dbo.usp_FidaTM_RefreshToken_RevokeAllForUser', 'P') IS NOT NULL DROP PROCEDURE dbo.usp_FidaTM_RefreshToken_RevokeAllForUser;
GO
CREATE PROCEDURE dbo.usp_FidaTM_RefreshToken_RevokeAllForUser
    @UserId INT
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE dbo.RefreshTokens
    SET RevokedAt = SYSUTCDATETIME()
    WHERE UserId = @UserId AND RevokedAt IS NULL;
END;
GO
