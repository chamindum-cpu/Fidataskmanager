using FidaTaskManager.Application.Services;
using FluentValidation;
using Microsoft.Extensions.DependencyInjection;

namespace FidaTaskManager.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplicationServices(this IServiceCollection services)
    {
        services.AddValidatorsFromAssembly(typeof(DependencyInjection).Assembly);

        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<ITenantService, TenantService>();
        services.AddScoped<IProjectService, ProjectService>();
        services.AddScoped<ISubTaskService, SubTaskService>();
        services.AddScoped<IGanttService, GanttService>();
        services.AddScoped<IWorkLogService, WorkLogService>();
        services.AddScoped<IAdminService, AdminService>();
        services.AddScoped<IPermissionService, PermissionService>();
        services.AddScoped<IAutomationEngine, AutomationEngine>();
        services.AddScoped<IAiChatService, AiChatService>();

        return services;
    }
}
