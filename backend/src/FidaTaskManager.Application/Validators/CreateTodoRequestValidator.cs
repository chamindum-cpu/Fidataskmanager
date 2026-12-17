using FidaTaskManager.Application.DTOs;
using FluentValidation;

namespace FidaTaskManager.Application.Validators;

public sealed class CreateTodoRequestValidator : AbstractValidator<CreateTodoRequest>
{
    public CreateTodoRequestValidator()
    {
        RuleFor(x => x.Title).NotEmpty().MaximumLength(300);
        RuleFor(x => x.Priority).Must(p => p is "Low" or "Medium" or "High");
    }
}
