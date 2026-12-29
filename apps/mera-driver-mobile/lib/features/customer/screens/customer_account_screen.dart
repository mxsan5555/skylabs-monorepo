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
import '../customer_demo.dart';

/// Customer account: identity, saved addresses, settings, sign out
/// (Stitch: customer, frame 19).
class CustomerAccountScreen extends StatelessWidget {
  const CustomerAccountScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return AppShell(
      config: ShellConfigs.customer,
      currentRoute: AppRoutes.customerAccount,
      title: AppStrings.account,
      actions: const [],
      body: PageBody(
        children: [
          ListTile(
            contentPadding: EdgeInsets.zero,
            leading: const PersonAvatar(
              name: DemoData.customerName,
              radius: AppSizes.avatarLarge / 2,
            ),
            title: Text(
              DemoData.customerName,
              style: theme.textTheme.titleLarge,
            ),
            subtitle: const Text(DemoData.customerPhone),
          ),
          Semantics(
            header: true,
            child: Text(
              AppStrings.savedAddresses,
              style: theme.textTheme.titleMedium,
            ),
          ),
          CardList(
            children: [
              for (final (icon, label, place) in CustomerDemo.addresses)
                ListTile(
                  leading: Icon(icon),
                  title: Text(label),
                  subtitle: Text(place),
                  onTap: () {},
                ),
            ],
          ),
          Align(
            alignment: Alignment.centerLeft,
            child: TextButton.icon(
              onPressed: () {},
              icon: const Icon(Icons.add),
              label: const Text(AppStrings.addAddress),
            ),
          ),
          CardList(
            children: [
              ListTile(
                leading: const Icon(Icons.receipt_long_outlined),
                title: const Text(AppStrings.paymentHistory),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => context.push(AppRoutes.paymentHistory),
              ),
              ListTile(
                leading: const Icon(Icons.notifications_outlined),
                title: const Text(AppStrings.notifications),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => context.push(AppRoutes.notifications),
              ),
              ListTile(
                leading: const Icon(Icons.swap_horiz),
                title: const Text(AppStrings.switchToDriver),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => context.go(AppRoutes.driverHome),
              ),
            ],
          ),
          Align(
            alignment: Alignment.centerLeft,
            child: TextButton.icon(
              onPressed: () => context.go(AppRoutes.signIn),
              icon: const Icon(Icons.logout),
              label: const Text(AppStrings.signOut),
            ),
          ),
        ],
      ),
    );
  }
}
