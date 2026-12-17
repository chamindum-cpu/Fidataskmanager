using FidaTaskManager.Application.DTOs;
using FluentValidation;

namespace FidaTaskManager.Application.Validators;

public sealed class CreateTenantRequestValidator : AbstractValidator<CreateTenantRequest>
{
    public CreateTenantRequestValidator()
    {
        RuleFor(x => x.ClientCode).NotEmpty().MaximumLength(50).Matches("^[A-Za-z0-9_-]+$");
        RuleFor(x => x.ClientName).NotEmpty().MaximumLength(200);
        RuleFor(x => x.DatabaseName).NotEmpty().MaximumLength(128).Matches("^[A-Za-z0-9_]+$");
    }
}
