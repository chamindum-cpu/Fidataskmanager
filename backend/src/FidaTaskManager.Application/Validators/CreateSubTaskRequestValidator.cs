using FidaTaskManager.Application.DTOs;
using FluentValidation;

namespace FidaTaskManager.Application.Validators;

public sealed class CreateSubTaskRequestValidator : AbstractValidator<CreateSubTaskRequest>
{
    public CreateSubTaskRequestValidator()
    {
        RuleFor(x => x.TaskId).GreaterThan(0);
        RuleFor(x => x.SubTaskName).NotEmpty().MaximumLength(300);
        RuleFor(x => x.PriorityId).InclusiveBetween(1, 3);
        RuleFor(x => x.WeightageValue).GreaterThan(0);
        RuleFor(x => x.EndDate).GreaterThanOrEqualTo(x => x.StartDate);
    }
}
