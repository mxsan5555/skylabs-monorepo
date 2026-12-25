import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/app_routes.dart';
import '../../../core/app_strings.dart';
import '../../../shared/widgets/card_list.dart';
import '../../../shared/widgets/fare_breakdown.dart';
import '../../../shared/widgets/flow_scaffold.dart';
import '../../../shared/widgets/spaced_column.dart';
import '../customer_demo.dart';

enum PayMethod { upi, card, cash }

/// Final fare and payment method (Stitch: customer, frame 12).
class TripCompleteScreen extends StatefulWidget {
  const TripCompleteScreen({super.key});

  @override
  State<TripCompleteScreen> createState() => _TripCompleteScreenState();
}

class _TripCompleteScreenState extends State<TripCompleteScreen> {
  PayMethod _method = PayMethod.upi;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    const breakdown = FareBreakdown(lines: CustomerDemo.finalLines);
    final total = AppStrings.rupees(breakdown.total);
    const methods = [
      (PayMethod.upi, Icons.account_balance_outlined, AppStrings.upi),
      (PayMethod.card, Icons.credit_card, AppStrings.card),
      (PayMethod.cash, Icons.payments_outlined, AppStrings.cashOnHand),
    ];

    return FlowScaffold(
      title: AppStrings.tripComplete,
      body: SpacedColumn(
        children: [
          Column(
            children: [
              Text(
                total,
                style: theme.textTheme.displaySmall?.copyWith(
                  color: colors.primary,
                ),
              ),
              Text(
                AppStrings.includesWait(CustomerDemo.waitMinutes),
                style: theme.textTheme.bodyMedium?.copyWith(
                  color: colors.onSurfaceVariant,
                ),
              ),
            ],
          ),
          breakdown,
          Semantics(
            header: true,
            child: Text(AppStrings.payWith, style: theme.textTheme.titleMedium),
          ),
          RadioGroup<PayMethod>(
            groupValue: _method,
            onChanged: (v) => setState(() => _method = v ?? _method),
            child: CardList(
              children: [
                for (final (value, icon, label) in methods)
                  RadioListTile<PayMethod>(
                    value: value,
                    secondary: Icon(icon),
                    title: Text(label),
                    controlAffinity: ListTileControlAffinity.trailing,
                  ),
              ],
            ),
          ),
        ],
      ),
      bottomBar: FilledButton(
        onPressed: () => context.push(AppRoutes.rateDriver),
        child: Text(AppStrings.pay(total)),
      ),
    );
  }
}
