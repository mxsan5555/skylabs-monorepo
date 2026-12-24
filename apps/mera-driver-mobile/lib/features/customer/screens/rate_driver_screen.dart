import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/app_routes.dart';
import '../../../core/app_strings.dart';
import '../../../core/theme/app_tokens.dart';
import '../../../shared/widgets/flow_scaffold.dart';
import '../../../shared/widgets/info_widgets.dart';
import '../../../shared/widgets/spaced_column.dart';
import '../customer_demo.dart';

/// Rate the driver after a trip (Stitch: customer, frame 13).
class RateDriverScreen extends StatefulWidget {
  const RateDriverScreen({super.key, this.driver = CustomerDemo.suresh});

  final DriverListing driver;

  @override
  State<RateDriverScreen> createState() => _RateDriverScreenState();
}

class _RateDriverScreenState extends State<RateDriverScreen> {
  int _stars = 0;
  final _tags = AppStrings.rateTags.take(2).toSet();

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final driver = widget.driver;

    return FlowScaffold(
      title: AppStrings.rateYourTrip,
      closeIcon: true,
      body: SpacedColumn(
        children: [
          Column(
            children: [
              PersonAvatar(name: driver.name, radius: AppSizes.avatarLarge / 2),
              const SizedBox(height: AppSpacing.groupInner + 4),
              Text(
                AppStrings.howWasTrip(driver.firstName),
                textAlign: TextAlign.center,
                style: theme.textTheme.titleLarge,
              ),
            ],
          ),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              for (var n = 1; n <= 5; n++)
                IconButton(
                  tooltip: AppStrings.starButton(n),
                  isSelected: n <= _stars,
                  icon: Icon(Icons.star_border, color: colors.outline),
                  selectedIcon: Icon(Icons.star, color: colors.primary),
                  iconSize: AppSizes.ratingStar,
                  onPressed: () => setState(() => _stars = n),
                ),
            ],
          ),
          Wrap(
            alignment: WrapAlignment.center,
            spacing: AppSpacing.groupInner,
            runSpacing: AppSpacing.groupInner,
            children: [
              for (final tag in AppStrings.rateTags)
                FilterChip(
                  label: Text(tag),
                  selected: _tags.contains(tag),
                  onSelected: (on) =>
                      setState(() => on ? _tags.add(tag) : _tags.remove(tag)),
                ),
            ],
          ),
          const TextField(
            minLines: 3,
            maxLines: 5,
            decoration: InputDecoration(
              labelText: AppStrings.addNote,
              hintText: AppStrings.addNoteHint,
            ),
          ),
        ],
      ),
      footer: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          FilledButton(
            onPressed: _stars > 0
                ? () => context.go(AppRoutes.customerHome)
                : null,
            child: const Text(AppStrings.submit),
          ),
          const SizedBox(height: AppSpacing.groupInner),
          TextButton(
            onPressed: () => context.go(AppRoutes.customerHome),
            child: const Text(AppStrings.skip),
          ),
        ],
      ),
    );
  }
}
