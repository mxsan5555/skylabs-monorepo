import 'package:flutter/material.dart';

import '../../../core/app_strings.dart';
import '../../../core/theme/app_tokens.dart';
import '../../../shared/widgets/card_list.dart';
import '../../../shared/widgets/flow_scaffold.dart';
import '../../../shared/widgets/info_widgets.dart';
import '../../../shared/widgets/spaced_column.dart';
import '../customer_demo.dart';

enum _PaymentFilter { all, paid, refunds }

/// Customer payments with a filter (Stitch: customer, frame 18).
class PaymentHistoryScreen extends StatefulWidget {
  const PaymentHistoryScreen({super.key});

  @override
  State<PaymentHistoryScreen> createState() => _PaymentHistoryScreenState();
}

class _PaymentHistoryScreenState extends State<PaymentHistoryScreen> {
  _PaymentFilter _filter = _PaymentFilter.all;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    const labels = {
      _PaymentFilter.all: AppStrings.all,
      _PaymentFilter.paid: AppStrings.paid,
      _PaymentFilter.refunds: AppStrings.refunds,
    };
    final payments = CustomerDemo.payments.where(
      (p) => switch (_filter) {
        _PaymentFilter.all => true,
        _PaymentFilter.paid => p.state == CustomerPaymentState.paid,
        _PaymentFilter.refunds => p.state == CustomerPaymentState.refund,
      },
    );

    return FlowScaffold(
      title: AppStrings.paymentsTitle,
      body: SpacedColumn(
        children: [
          Wrap(
            spacing: AppSpacing.groupInner,
            children: [
              for (final f in _PaymentFilter.values)
                ChoiceChip(
                  label: Text(labels[f]!),
                  selected: _filter == f,
                  onSelected: (_) => setState(() => _filter = f),
                ),
            ],
          ),
          CardList(
            children: [
              for (final p in payments)
                ListTile(
                  title: Text(p.title),
                  subtitle: Wrap(
                    spacing: AppSpacing.groupInner,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: [
                      Text(p.method),
                      switch (p.state) {
                        CustomerPaymentState.paid => StatusChip(
                          label: AppStrings.paid,
                          background: colors.secondaryContainer,
                          foreground: colors.onSecondaryContainer,
                        ),
                        CustomerPaymentState.refund => StatusChip(
                          label: AppStrings.refund,
                          background: colors.tertiaryContainer,
                          foreground: colors.onTertiaryContainer,
                        ),
                        CustomerPaymentState.failed => StatusChip(
                          label: AppStrings.failed,
                          background: colors.errorContainer,
                          foreground: colors.onErrorContainer,
                        ),
                      },
                    ],
                  ),
                  trailing: Text(
                    p.state == CustomerPaymentState.refund
                        ? AppStrings.plusRupees(p.amount)
                        : AppStrings.rupees(p.amount),
                    style: theme.textTheme.titleSmall,
                  ),
                ),
            ],
          ),
        ],
      ),
    );
  }
}
