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

/// Confirm a cancellation with a reason (Stitch: customer, frame 14).
class CancelBookingScreen extends StatefulWidget {
  const CancelBookingScreen({super.key});

  @override
  State<CancelBookingScreen> createState() => _CancelBookingScreenState();
}

class _CancelBookingScreenState extends State<CancelBookingScreen> {
  String _reason = AppStrings.cancelReasons.first;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;

    return FlowScaffold(
      title: AppStrings.cancelBookingTitle,
      closeIcon: true,
      body: SpacedColumn(
        children: [
          ToneCard(
            color: colors.secondaryContainer,
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Icon(Icons.info_outline, color: colors.onSecondaryContainer),
                const SizedBox(width: AppSpacing.groupInner + 4),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        AppStrings.noFeeNow,
                        style: theme.textTheme.titleMedium?.copyWith(
                          color: colors.onSecondaryContainer,
                        ),
                      ),
                      Text(
                        AppStrings.freeCancelUntil(
                          CustomerDemo.freeCancelWindow,
                        ),
                        style: theme.textTheme.bodyMedium?.copyWith(
                          color: colors.onSecondaryContainer,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          Semantics(
            header: true,
            child: Text(
              AppStrings.whyCancelling,
              style: theme.textTheme.titleMedium,
            ),
          ),
          RadioGroup<String>(
            groupValue: _reason,
            onChanged: (v) => setState(() => _reason = v ?? _reason),
            child: CardList(
              children: [
                for (final reason in AppStrings.cancelReasons)
                  RadioListTile<String>(value: reason, title: Text(reason)),
              ],
            ),
          ),
        ],
      ),
      footer: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor: colors.error,
              foregroundColor: colors.onError,
            ),
            onPressed: () => context.go(AppRoutes.myBookings),
            child: const Text(AppStrings.yesCancel),
          ),
          const SizedBox(height: AppSpacing.groupInner),
          TextButton(
            onPressed: () => Navigator.maybePop(context),
            child: const Text(AppStrings.keepBooking),
          ),
        ],
      ),
    );
  }
}
