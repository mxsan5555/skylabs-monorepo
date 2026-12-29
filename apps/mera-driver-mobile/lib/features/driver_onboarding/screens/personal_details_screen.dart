import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/app_routes.dart';
import '../../../core/app_strings.dart';
import '../../../core/theme/app_tokens.dart';
import '../../../shared/widgets/card_list.dart';
import '../../../shared/widgets/flow_scaffold.dart';
import '../onboarding_steps.dart';

/// Onboarding step 1: the list of detail sections
/// (Stitch: driver-onboarding, frame 1).
class PersonalDetailsScreen extends StatelessWidget {
  const PersonalDetailsScreen({super.key, this.sections = defaultSections});

  static const defaultSections = [
    ChecklistItem(
      label: AppStrings.sectionPersonal,
      required: true,
      done: true,
    ),
    ChecklistItem(label: AppStrings.sectionAddress, required: true, done: true),
    ChecklistItem(label: AppStrings.sectionHealth, required: true),
    ChecklistItem(label: AppStrings.sectionBank, required: true),
    ChecklistItem(label: AppStrings.sectionEducation),
    ChecklistItem(label: AppStrings.sectionEmployment),
  ];

  final List<ChecklistItem> sections;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;

    return FlowScaffold(
      title: AppStrings.yourDetails,
      body: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const OnboardingProgress(step: OnboardingStep.details),
          const SizedBox(height: AppSpacing.groupGap),
          CardList(
            children: [
              for (final section in sections)
                ListTile(
                  leading: StepStatusIcon(done: section.done),
                  title: Text(section.label),
                  trailing: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      if (section.required)
                        Text(
                          AppStrings.required,
                          style: theme.textTheme.labelMedium?.copyWith(
                            color: section.done
                                ? colors.onSurfaceVariant
                                : colors.primary,
                          ),
                        ),
                      const SizedBox(width: AppSpacing.groupInner),
                      Icon(Icons.chevron_right, color: colors.onSurfaceVariant),
                    ],
                  ),
                  // Section forms are the next Stitch export.
                  onTap: () {},
                ),
            ],
          ),
        ],
      ),
      bottomBar: FilledButton(
        onPressed: requiredItemsDone(sections)
            ? () => context.push(AppRoutes.onboardingDocuments)
            : null,
        child: const Text(AppStrings.nextDocuments),
      ),
    );
  }
}
