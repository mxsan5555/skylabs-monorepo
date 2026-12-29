import 'package:flutter/material.dart';

import '../../../core/app_strings.dart';
import '../../../core/demo_data.dart';
import '../../../core/theme/app_tokens.dart';
import '../../../shared/widgets/card_list.dart';
import '../../../shared/widgets/flow_scaffold.dart';
import '../../../shared/widgets/info_widgets.dart';
import '../../../shared/widgets/spaced_column.dart';
import '../trip_summary.dart';

enum EarningsPeriod { today, week, month }

/// Earnings for a period, the daily breakdown and payments
/// (Stitch: driver, frame 6).
class EarningsScreen extends StatefulWidget {
  const EarningsScreen({super.key});

  @override
  State<EarningsScreen> createState() => _EarningsScreenState();
}

class _EarningsScreenState extends State<EarningsScreen> {
  EarningsPeriod _period = EarningsPeriod.week;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    const labels = {
      EarningsPeriod.today: AppStrings.today,
      EarningsPeriod.week: AppStrings.periodWeek,
      EarningsPeriod.month: AppStrings.periodMonth,
    };

    return FlowScaffold(
      title: AppStrings.earningsTitle,
      body: SpacedColumn(
        children: [
          Wrap(
            spacing: AppSpacing.groupInner,
            children: [
              for (final period in EarningsPeriod.values)
                ChoiceChip(
                  label: Text(labels[period]!),
                  selected: _period == period,
                  onSelected: (_) => setState(() => _period = period),
                ),
            ],
          ),
          ToneCard(
            color: colors.primaryContainer,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  AppStrings.totalEarnings,
                  style: theme.textTheme.labelLarge?.copyWith(
                    color: colors.onPrimaryContainer,
                  ),
                ),
                Text(
                  AppStrings.rupees(DemoData.weekTotal),
                  style: theme.textTheme.displaySmall?.copyWith(
                    color: colors.primary,
                  ),
                ),
                const SizedBox(height: AppSpacing.groupGap),
                Row(
                  children: [
                    Expanded(
                      child: StatTile(
                        value: AppStrings.tripsCount(DemoData.weekTrips),
                        label: AppStrings.completed,
                        color: colors.onPrimaryContainer,
                      ),
                    ),
                    Expanded(
                      child: StatTile(
                        value: AppStrings.rupees(DemoData.weekPenalties),
                        label: AppStrings.penalties,
                        color: colors.onPrimaryContainer,
                      ),
                    ),
                    Expanded(
                      child: StatTile(
                        value: AppStrings.rupees(DemoData.weekPaidOut),
                        label: AppStrings.paidOut,
                        color: colors.onPrimaryContainer,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          ToneCard(
            color: colors.surfaceContainer,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(
                  AppStrings.dailyBreakdown,
                  style: theme.textTheme.titleSmall,
                ),
                const SizedBox(height: AppSpacing.groupGap),
                _DailyBars(values: DemoData.weekDaily),
              ],
            ),
          ),
          Semantics(
            header: true,
            child: Text(
              AppStrings.paymentsTitle,
              style: theme.textTheme.titleMedium,
            ),
          ),
          CardList(
            children: [
              for (final line in DemoPayments.week)
                ListTile(
                  title: Text(line.title),
                  trailing: switch (line.kind) {
                    PaymentKind.earning => Text(
                      AppStrings.plusRupees(line.amount),
                      style: theme.textTheme.titleSmall?.copyWith(
                        color: colors.primary,
                      ),
                    ),
                    PaymentKind.penalty => Text(
                      AppStrings.minusRupees(line.amount),
                      style: theme.textTheme.titleSmall?.copyWith(
                        color: colors.error,
                      ),
                    ),
                    PaymentKind.payout => Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        StatusChip(
                          label: AppStrings.paid,
                          background: colors.secondaryContainer,
                          foreground: colors.onSecondaryContainer,
                        ),
                        const SizedBox(width: AppSpacing.groupInner),
                        Text(
                          AppStrings.rupees(line.amount),
                          style: theme.textTheme.titleSmall,
                        ),
                      ],
                    ),
                  },
                ),
            ],
          ),
          CardList(
            children: [
              ListTile(
                leading: const Icon(Icons.account_balance_outlined),
                title: Text(AppStrings.bankOrUpi(DemoData.payoutAccount)),
                trailing: const Icon(Icons.chevron_right),
                onTap: () {},
              ),
            ],
          ),
        ],
      ),
    );
  }
}

/// One bar per weekday, drawn with M3 linear progress indicators turned
/// upright; [values] are shares of the best day (0 to 1).
class _DailyBars extends StatelessWidget {
  const _DailyBars({required this.values});

  final List<double> values;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Row(
      children: [
        for (var i = 0; i < values.length; i++)
          Expanded(
            child: Column(
              children: [
                SizedBox(
                  height: AppSizes.chartHeight,
                  child: RotatedBox(
                    quarterTurns: 3,
                    child: LinearProgressIndicator(
                      value: values[i],
                      minHeight: AppSpacing.groupGap,
                      borderRadius: BorderRadius.circular(AppRadius.card),
                      semanticsLabel: AppStrings.weekdayInitials[i],
                    ),
                  ),
                ),
                const SizedBox(height: AppSpacing.groupInner),
                Text(
                  AppStrings.weekdayInitials[i],
                  style: theme.textTheme.labelMedium?.copyWith(
                    color: theme.colorScheme.onSurfaceVariant,
                  ),
                ),
              ],
            ),
          ),
      ],
    );
  }
}
