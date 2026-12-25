import 'package:flutter/material.dart';

import '../../core/app_strings.dart';
import '../../shared/widgets/step_progress.dart';

/// The four application steps, in order.
enum OnboardingStep {
  details(AppStrings.stepDetails),
  documents(AppStrings.documents),
  preferences(AppStrings.stepPreferences),
  submit(AppStrings.stepSubmit);

  const OnboardingStep(this.name);

  final String name;

  int get number => index + 1;
}

/// A row in a step checklist (section or document).
class ChecklistItem {
  const ChecklistItem({
    required this.label,
    this.required = false,
    this.done = false,
  });

  final String label;
  final bool required;
  final bool done;
}

/// Next is allowed once every required item is done.
bool requiredItemsDone(List<ChecklistItem> items) =>
    items.every((item) => !item.required || item.done);

/// Step label and progress for [step].
class OnboardingProgress extends StatelessWidget {
  const OnboardingProgress({super.key, required this.step});

  final OnboardingStep step;

  @override
  Widget build(BuildContext context) {
    final total = OnboardingStep.values.length;
    return StepProgress(
      label: AppStrings.stepOf(step.number, total, step.name),
      step: step.number,
      total: total,
    );
  }
}
