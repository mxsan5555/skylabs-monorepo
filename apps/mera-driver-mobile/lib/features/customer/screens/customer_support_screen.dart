import 'package:flutter/material.dart';

import '../../../core/app_routes.dart';
import '../../../core/app_strings.dart';
import '../../../core/theme/app_tokens.dart';
import '../../../shared/widgets/card_list.dart';
import '../../../shared/widgets/info_widgets.dart';
import '../../../shared/widgets/page_body.dart';
import '../../../shared/widgets/shell/app_shell.dart';
import '../../shell/shell_configs.dart';

/// Customer help: safety line, common questions, report a problem
/// (Stitch: customer, frame 20).
class CustomerSupportScreen extends StatelessWidget {
  const CustomerSupportScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;

    return AppShell(
      config: ShellConfigs.customer,
      currentRoute: AppRoutes.customerSupport,
      title: AppStrings.support,
      actions: const [],
      body: PageBody(
        children: [
          ToneCard(
            color: colors.errorContainer,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Icon(Icons.emergency_outlined, color: colors.onErrorContainer),
                const SizedBox(height: AppSpacing.groupInner),
                Semantics(
                  header: true,
                  child: Text(
                    AppStrings.tripIssueTitle,
                    style: theme.textTheme.titleMedium?.copyWith(
                      color: colors.onErrorContainer,
                    ),
                  ),
                ),
                Text(
                  AppStrings.tripIssueBody,
                  style: theme.textTheme.bodyMedium?.copyWith(
                    color: colors.onErrorContainer,
                  ),
                ),
                const SizedBox(height: AppSpacing.groupInner + 4),
                FilledButton.icon(
                  style: FilledButton.styleFrom(
                    backgroundColor: colors.error,
                    foregroundColor: colors.onError,
                  ),
                  onPressed: () {},
                  icon: const Icon(Icons.call),
                  label: const Text(AppStrings.callSafetyLine),
                ),
              ],
            ),
          ),
          CardList(
            title: AppStrings.commonQuestions,
            children: [
              for (final (question, answer) in AppStrings.customerFaqs)
                ExpansionTile(
                  title: Text(question),
                  shape: const Border(),
                  childrenPadding: const EdgeInsets.fromLTRB(
                    AppSpacing.groupGap,
                    0,
                    AppSpacing.groupGap,
                    AppSpacing.groupGap,
                  ),
                  expandedAlignment: Alignment.centerLeft,
                  children: [
                    Text(
                      answer,
                      style: theme.textTheme.bodyMedium?.copyWith(
                        color: colors.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
            ],
          ),
          OutlinedButton(
            onPressed: () {},
            child: const Text(AppStrings.reportProblem),
          ),
        ],
      ),
    );
  }
}
