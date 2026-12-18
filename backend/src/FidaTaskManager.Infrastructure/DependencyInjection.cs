using FidaTaskManager.Domain.Interfaces;
using FidaTaskManager.Infrastructure.Configuration;
using FidaTaskManager.Infrastructure.Data;
using FidaTaskManager.Infrastructure.Repositories;
using FidaTaskManager.Infrastructure.Security;
using FidaTaskManager.Infrastructure.Services;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace FidaTaskManager.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructureServices(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        services.AddMemoryCache();

        services.AddOptions<DatabaseOptions>()
            .Bind(configuration.GetSection(DatabaseOptions.SectionName))
            .Validate(o => !string.IsNullOrWhiteSpace(o.Server) && !string.IsNullOrWhiteSpace(o.UserId) && !string.IsNullOrWhiteSpace(o.CentralDatabase),
                "Database:Server, Database:UserId, and Database:CentralDatabase must be configured.")
            .ValidateOnStart();

        services.AddOptions<JwtOptions>()
            .Bind(configuration.GetSection(JwtOptions.SectionName))
            .Validate(o => !string.IsNullOrWhiteSpace(o.SecretKey) && o.SecretKey.Length >= 32,
                "Jwt:SecretKey must be at least 32 characters.")
            .ValidateOnStart();

        services.AddOptions<UploadOptions>()
            .Bind(configuration.GetSection(UploadOptions.SectionName));

        services.AddOptions<GoogleCloudStorageOptions>()
            .Bind(configuration.GetSection(GoogleCloudStorageOptions.SectionName));

        services.AddOptions<AiAssistantOptions>()
            .Bind(configuration.GetSection(AiAssistantOptions.SectionName));

        // Scoped per-request tenant context & DB factories
        services.AddScoped<ITenantContext, TenantContext>();
        services.AddScoped<SqlConnectionFactory>();
        services.AddScoped<ICentralDbConnectionFactory>(sp => sp.GetRequiredService<SqlConnectionFactory>());
        services.AddScoped<ITenantConnectionFactory>(sp => sp.GetRequiredService<SqlConnectionFactory>());

        // Security & Utility services
        services.AddSingleton<IPasswordHasher, BcryptPasswordHasher>();
        services.AddSingleton<ITokenService, JwtTokenService>();
        services.AddSingleton<IHtmlSanitizerService, HtmlSanitizerService>();
        services.AddSingleton<IExcelExportService, ExcelExportService>();

        var gcsBucket = configuration[$"{GoogleCloudStorageOptions.SectionName}:BucketName"];
        if (!string.IsNullOrWhiteSpace(gcsBucket))
            services.AddSingleton<IFileStorageService, GoogleCloudFileStorageService>();
        else
            services.AddSingleton<IFileStorageService, LocalFileStorageService>();

        // Repositories
        services.AddScoped<ITenantRepository, TenantRepository>();
        services.AddScoped<IUserRepository, UserRepository>();
        services.AddScoped<IProjectRepository, ProjectRepository>();
        services.AddScoped<ISubTaskRepository, SubTaskRepository>();
        services.AddScoped<IWorkLogRepository, WorkLogRepository>();
        services.AddScoped<IMilestoneRepository, MilestoneRepository>();
        services.AddScoped<ICommentRepository, CommentRepository>();
        services.AddScoped<ITemplateRepository, TemplateRepository>();
        services.AddScoped<ITodoRepository, TodoRepository>();
        services.AddScoped<IClientRepository, ClientRepository>();
        services.AddScoped<IHolidayRepository, HolidayRepository>();
        services.AddScoped<IDocumentRepository, DocumentRepository>();
        services.AddScoped<INotificationRepository, NotificationRepository>();
        services.AddScoped<IAuditLogRepository, AuditLogRepository>();
        services.AddScoped<IPermissionRepository, PermissionRepository>();
        services.AddScoped<ISubTaskExtrasRepository, SubTaskExtrasRepository>();
        services.AddScoped<ICustomizationRepository, CustomizationRepository>();
        services.AddScoped<IWorkspacePowerRepository, WorkspacePowerRepository>();
        services.AddScoped<IAiChatRepository, AiChatRepository>();
        services.AddSingleton<IAiCompletionProvider, AiCompletionProvider>();

        return services;
    }
}
