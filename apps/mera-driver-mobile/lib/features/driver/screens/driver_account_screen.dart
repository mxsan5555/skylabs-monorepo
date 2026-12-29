import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/app_routes.dart';
import '../../../core/app_strings.dart';
import '../../../core/demo_data.dart';
import '../../../core/theme/app_tokens.dart';
import '../../../shared/widgets/card_list.dart';
import '../../../shared/widgets/info_widgets.dart';
import '../../../shared/widgets/page_body.dart';
import '../../../shared/widgets/shell/app_shell.dart';
import '../../shell/shell_configs.dart';

/// Driver account: identity, document alert, settings lists, sign out
/// (Stitch: driver, frame 7).
class DriverAccountScreen extends StatelessWidget {
  const DriverAccountScreen({super.key, this.showDocumentAlert = true});

  final bool showDocumentAlert;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;

    ListTile item(IconData icon, String label, [String? route]) => ListTile(
      leading: Icon(icon),
      title: Text(label),
      trailing: const Icon(Icons.chevron_right),
      // Destinations without a route are later Stitch exports.
      onTap: () => route == null ? null : context.push(route),
    );

    return AppShell(
      config: ShellConfigs.driver,
      currentRoute: AppRoutes.driverAccount,
      title: AppStrings.account,
      actions: const [],
      body: PageBody(
        children: [
          Column(
            children: [
              const PersonAvatar(
                name: DemoData.driverName,
                radius: AppSizes.avatarLarge / 2,
              ),
              const SizedBox(height: AppSpacing.groupInner + 4),
              Text(DemoData.driverName, style: theme.textTheme.titleLarge),
              const SizedBox(height: 4),
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(
                    Icons.star,
                    size: AppSizes.brandIcon,
                    color: colors.primary,
                  ),
                  const SizedBox(width: 4),
                  Text(
                    AppStrings.ratingSummary(
                      DemoData.driverRating,
                      DemoData.driverRatingCount,
                    ),
                    style: theme.textTheme.bodyMedium,
                  ),
                ],
              ),
              const SizedBox(height: AppSpacing.groupInner),
              Chip(
                avatar: Icon(
                  Icons.verified_user_outlined,
                  color: colors.onSecondaryContainer,
                ),
                label: const Text(AppStrings.kycVerified),
                side: BorderSide.none,
                backgroundColor: colors.secondaryContainer,
                labelStyle: theme.textTheme.labelMedium?.copyWith(
                  color: colors.onSecondaryContainer,
                ),
              ),
            ],
          ),
          if (showDocumentAlert)
            ToneCard(
              color: colors.tertiaryContainer,
              child: Row(
                children: [
                  Expanded(
                    child: Text(
                      AppStrings.expiresIn(
                        DemoData.expiringDocument,
                        DemoData.expiringDays,
                      ),
                      style: theme.textTheme.bodyMedium?.copyWith(
                        color: colors.onTertiaryContainer,
                      ),
                    ),
                  ),
                  const SizedBox(width: AppSpacing.groupInner),
                  FilledButton.tonal(
                    onPressed: () =>
                        context.push(AppRoutes.onboardingDocuments),
                    child: const Text(AppStrings.update),
                  ),
                ],
              ),
            ),
          CardList(
            children: [
              item(
                Icons.person_outline,
                AppStrings.personalDetails,
                AppRoutes.onboardingDetails,
              ),
              item(
                Icons.badge_outlined,
                AppStrings.documents,
                AppRoutes.onboardingDocuments,
              ),
              item(
                Icons.tune,
                AppStrings.jobPreferences,
                AppRoutes.onboardingPreferences,
              ),
              item(Icons.directions_car_outlined, AppStrings.vehicles),
            ],
          ),
          CardList(
            children: [
              item(
                Icons.currency_rupee,
                AppStrings.earningsAndPayments,
                AppRoutes.driverEarnings,
              ),
              item(Icons.account_balance_outlined, AppStrings.bankOrUpiTitle),
            ],
          ),
          CardList(
            children: [
              item(Icons.notifications_outlined, AppStrings.notifications),
              item(Icons.translate, AppStrings.language),
              item(Icons.description_outlined, AppStrings.terms),
              item(Icons.shield_outlined, AppStrings.privacy),
              item(
                Icons.support_agent,
                AppStrings.support,
                AppRoutes.driverSupport,
              ),
            ],
          ),
          TextButton(
            onPressed: () => context.go(AppRoutes.signIn),
            child: const Text(AppStrings.signOut),
          ),
        ],
      ),
    );
  }
}
