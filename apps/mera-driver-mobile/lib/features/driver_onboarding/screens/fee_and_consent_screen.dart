import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/app_routes.dart';
import '../../../core/app_strings.dart';
import '../../../core/demo_data.dart';
import '../../../core/theme/app_tokens.dart';
import '../../../shared/widgets/card_list.dart';
import '../../../shared/widgets/flow_scaffold.dart';
import '../onboarding_steps.dart';

/// Onboarding step 4: summary, application fee and consent
/// (Stitch: driver-onboarding, frame 4).
class FeeAndConsentScreen extends StatefulWidget {
  const FeeAndConsentScreen({super.key, this.fee = DemoData.applicationFee});

  final int fee;

  @override
  State<FeeAndConsentScreen> createState() => _FeeAndConsentScreenState();
}

class _FeeAndConsentScreenState extends State<FeeAndConsentScreen> {
  bool _accepted = false;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final link = TextStyle(
      color: colors.primary,
      decoration: TextDecoration.underline,
      decorationColor: colors.primary,
    );

    return FlowScaffold(
      title: AppStrings.submitApplication,
      body: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const OnboardingProgress(step: OnboardingStep.submit),
          const SizedBox(height: AppSpacing.groupGap),
          CardList(
            children: [
              for (final line in [
                AppStrings.detailsDone,
                AppStrings.documentsDone,
                AppStrings.preferencesDone,
              ])
                ListTile(
                  leading: const StepStatusIcon(done: true),
                  title: Text(line),
                ),
            ],
          ),
          const SizedBox(height: AppSpacing.groupGap),
          Card.filled(
            margin: EdgeInsets.zero,
            color: colors.primaryContainer,
            child: Padding(
              padding: const EdgeInsets.all(AppSpacing.groupGap),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          AppStrings.applicationFee,
                          style: theme.textTheme.titleMedium?.copyWith(
                            color: colors.onPrimaryContainer,
                          ),
                        ),
                      ),
                      Text(
                        AppStrings.rupees(widget.fee),
                        style: theme.textTheme.titleLarge?.copyWith(
                          color: colors.primary,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Text(
                    AppStrings.feeNotRefunded,
                    style: theme.textTheme.bodyMedium?.copyWith(
                      color: colors.onPrimaryContainer,
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: AppSpacing.groupInner),
          CheckboxListTile(
            value: _accepted,
            onChanged: (v) => setState(() => _accepted = v ?? false),
            controlAffinity: ListTileControlAffinity.leading,
            contentPadding: EdgeInsets.zero,
            title: Text.rich(
              TextSpan(
                style: theme.textTheme.bodyMedium,
                children: [
                  const TextSpan(text: AppStrings.consentPrefix),
                  TextSpan(text: AppStrings.terms, style: link),
                  const TextSpan(text: AppStrings.consentJoin),
                  TextSpan(text: AppStrings.feeRule, style: link),
                ],
              ),
            ),
          ),
        ],
      ),
      bottomBar: FilledButton(
        onPressed: _accepted ? () => context.go(AppRoutes.kycStatus) : null,
        child: Text(AppStrings.payAndSubmit(widget.fee)),
      ),
    );
  }
}
