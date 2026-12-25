import 'package:flutter/material.dart';

import '../../../core/app_strings.dart';
import '../../../core/theme/app_tokens.dart';
import '../../../shared/widgets/info_widgets.dart';
import '../customer_demo.dart';

/// A driver as a card: avatar, name, rating and facts, language chips, and
/// an optional [action] (View, Send request) and [price].
class DriverSummaryCard extends StatelessWidget {
  const DriverSummaryCard({
    super.key,
    required this.driver,
    this.onTap,
    this.action,
    this.price,
    this.showVehicles = false,
  });

  final DriverListing driver;
  final VoidCallback? onTap;
  final Widget? action;
  final int? price;

  /// Vehicles and trip count instead of experience (results, alternatives).
  final bool showVehicles;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final muted = theme.textTheme.bodySmall?.copyWith(
      color: colors.onSurfaceVariant,
    );
    final facts = showVehicles
        ? '${AppStrings.tripsDone(driver.trips)} · '
              '${driver.vehicles.take(2).join(', ')} · '
              '${AppStrings.kmAway(driver.km)}'
        : '${AppStrings.yearsExperience(driver.years)} · '
              '${AppStrings.kmAway(driver.km)}';

    return Card.filled(
      margin: EdgeInsets.zero,
      color: colors.surfaceContainer,
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(AppSpacing.groupGap),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  PersonAvatar(name: driver.name),
                  const SizedBox(width: AppSpacing.groupInner + 4),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(driver.name, style: theme.textTheme.titleMedium),
                        Row(
                          children: [
                            Icon(
                              Icons.star,
                              size: AppSizes.brandIcon,
                              color: colors.primary,
                            ),
                            const SizedBox(width: 4),
                            Flexible(
                              child: Text(
                                AppStrings.ratingWithCount(
                                  driver.rating,
                                  driver.ratingCount,
                                ),
                                style: theme.textTheme.bodyMedium,
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  if (price != null)
                    Text(
                      AppStrings.rupees(price!),
                      style: theme.textTheme.titleMedium?.copyWith(
                        color: colors.primary,
                      ),
                    ),
                ],
              ),
              const SizedBox(height: AppSpacing.groupInner),
              if (driver.online)
                Padding(
                  padding: const EdgeInsets.only(bottom: 4),
                  child: StatusChip(
                    label: AppStrings.onlineNow,
                    background: colors.primaryContainer,
                    foreground: colors.onPrimaryContainer,
                  ),
                ),
              Text(facts, style: muted),
              const SizedBox(height: AppSpacing.groupInner),
              Wrap(
                spacing: AppSpacing.groupInner,
                runSpacing: AppSpacing.groupInner,
                children: [
                  for (final language in driver.languages)
                    StatusChip(
                      label: language,
                      background: colors.secondaryContainer,
                      foreground: colors.onSecondaryContainer,
                    ),
                ],
              ),
              if (action != null) ...[
                // Keeps actions level across a grid row of uneven cards.
                const Spacer(),
                const SizedBox(height: AppSpacing.groupInner + 4),
                SizedBox(width: double.infinity, child: action),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
