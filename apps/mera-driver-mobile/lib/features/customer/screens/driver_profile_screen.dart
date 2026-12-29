import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/app_routes.dart';
import '../../../core/app_strings.dart';
import '../../../core/theme/app_tokens.dart';
import '../../../shared/widgets/card_list.dart';
import '../../../shared/widgets/flow_scaffold.dart';
import '../../../shared/widgets/info_widgets.dart';
import '../../../shared/widgets/spaced_column.dart';
import '../customer_demo.dart';

/// A driver's public profile (Stitch: customer, frame 4).
class DriverProfileScreen extends StatefulWidget {
  const DriverProfileScreen({super.key, this.driver = CustomerDemo.suresh});

  final DriverListing driver;

  @override
  State<DriverProfileScreen> createState() => _DriverProfileScreenState();
}

class _DriverProfileScreenState extends State<DriverProfileScreen> {
  bool _aboutExpanded = false;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final driver = widget.driver;

    Widget chips(String title, List<String> values) => Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(title, style: theme.textTheme.titleSmall),
        const SizedBox(height: AppSpacing.groupInner),
        Wrap(
          spacing: AppSpacing.groupInner,
          runSpacing: AppSpacing.groupInner,
          children: [
            for (final v in values)
              StatusChip(
                label: v,
                background: colors.secondaryContainer,
                foreground: colors.onSecondaryContainer,
              ),
          ],
        ),
      ],
    );

    Widget heading(String text, {Widget? trailing}) => Row(
      children: [
        Expanded(
          child: Semantics(
            header: true,
            child: Text(text, style: theme.textTheme.titleMedium),
          ),
        ),
        ?trailing,
      ],
    );

    return FlowScaffold(
      actions: [
        IconButton(
          tooltip: AppStrings.share,
          icon: const Icon(Icons.share_outlined),
          onPressed: () {},
        ),
      ],
      body: SpacedColumn(
        children: [
          Column(
            children: [
              PersonAvatar(name: driver.name, radius: AppSizes.avatarLarge / 2),
              const SizedBox(height: AppSpacing.groupInner + 4),
              Semantics(
                header: true,
                child: Text(driver.name, style: theme.textTheme.headlineSmall),
              ),
              const SizedBox(height: AppSpacing.groupInner),
              StatusChip(
                label: AppStrings.kycVerified,
                background: colors.secondaryContainer,
                foreground: colors.onSecondaryContainer,
              ),
            ],
          ),
          ToneCard(
            color: colors.surfaceContainer,
            child: Row(
              children: [
                Expanded(
                  child: StatTile(
                    value: AppStrings.ratingWithCount(
                      driver.rating,
                      driver.ratingCount,
                    ),
                    label: AppStrings.rating,
                  ),
                ),
                Expanded(
                  child: StatTile(
                    value: AppStrings.yearsShort(driver.years),
                    label: AppStrings.experience,
                  ),
                ),
                Expanded(
                  child: StatTile(
                    value: AppStrings.tripsDone(driver.trips),
                    label: AppStrings.completed,
                  ),
                ),
              ],
            ),
          ),
          heading(AppStrings.about),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                CustomerDemo.about,
                maxLines: _aboutExpanded ? null : 2,
                overflow: _aboutExpanded ? null : TextOverflow.ellipsis,
                style: theme.textTheme.bodyMedium,
              ),
              TextButton(
                onPressed: () =>
                    setState(() => _aboutExpanded = !_aboutExpanded),
                child: Text(
                  _aboutExpanded ? AppStrings.showLess : AppStrings.showMore,
                ),
              ),
            ],
          ),
          chips(AppStrings.languagesTitle, driver.languages),
          chips(AppStrings.vehiclesTitle, driver.vehicles),
          heading(AppStrings.works),
          CardList(
            children: [
              for (final (icon, text) in CustomerDemo.works)
                ListTile(leading: Icon(icon), title: Text(text)),
            ],
          ),
          heading(
            AppStrings.reviews,
            trailing: TextButton(
              onPressed: () {},
              child: const Text(AppStrings.seeAll),
            ),
          ),
          CardList(
            children: [
              for (final (name, stars, text) in CustomerDemo.reviews)
                ListTile(
                  leading: PersonAvatar(name: name),
                  title: Row(
                    children: [
                      Expanded(child: Text(name)),
                      StarRating(
                        count: stars,
                        semanticLabel: AppStrings.starsOutOf(stars, 5),
                      ),
                    ],
                  ),
                  subtitle: Text(text),
                ),
            ],
          ),
        ],
      ),
      bottomBar: FilledButton(
        onPressed: () => context.push(AppRoutes.bookingRequest),
        child: Text(AppStrings.book(driver.firstName)),
      ),
    );
  }
}
