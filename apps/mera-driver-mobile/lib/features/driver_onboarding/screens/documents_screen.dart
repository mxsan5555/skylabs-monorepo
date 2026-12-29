import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/app_routes.dart';
import '../../../core/app_strings.dart';
import '../../../core/theme/app_tokens.dart';
import '../../../shared/widgets/card_list.dart';
import '../../../shared/widgets/flow_scaffold.dart';
import '../onboarding_steps.dart';

/// Onboarding step 2: document checklist
/// (Stitch: driver-onboarding, frame 2).
class DocumentsScreen extends StatelessWidget {
  const DocumentsScreen({super.key, this.documents = defaultDocuments});

  static const defaultDocuments = [
    ChecklistItem(
      label: AppStrings.docDrivingLicence,
      required: true,
      done: true,
    ),
    ChecklistItem(label: AppStrings.docPoliceVerification, required: true),
    ChecklistItem(label: AppStrings.docAadhaar),
    ChecklistItem(label: AppStrings.docPhotoId),
    ChecklistItem(label: AppStrings.docVehiclePapers),
  ];

  final List<ChecklistItem> documents;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;

    return FlowScaffold(
      title: AppStrings.documents,
      body: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const OnboardingProgress(step: OnboardingStep.documents),
          const SizedBox(height: AppSpacing.groupGap),
          CardList(
            children: [
              for (final doc in documents)
                ListTile(
                  leading: doc.done ? const StepStatusIcon(done: true) : null,
                  title: Text(doc.label),
                  subtitle: doc.required && !doc.done
                      ? Text(
                          AppStrings.required,
                          style: theme.textTheme.labelMedium?.copyWith(
                            color: colors.primary,
                          ),
                        )
                      : null,
                  trailing: doc.done
                      ? Text(
                          AppStrings.uploaded,
                          style: theme.textTheme.labelMedium?.copyWith(
                            color: colors.primary,
                          ),
                        )
                      // The document form is the next Stitch export.
                      : TextButton(
                          onPressed: () {},
                          child: const Text(AppStrings.add),
                        ),
                ),
            ],
          ),
        ],
      ),
      bottomBar: FilledButton(
        onPressed: requiredItemsDone(documents)
            ? () => context.push(AppRoutes.onboardingPreferences)
            : null,
        child: const Text(AppStrings.nextPreferences),
      ),
    );
  }
}
