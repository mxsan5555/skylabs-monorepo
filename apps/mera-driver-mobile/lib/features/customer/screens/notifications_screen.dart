import 'package:flutter/material.dart';

import '../../../core/app_strings.dart';
import '../../../shared/widgets/card_list.dart';
import '../../../shared/widgets/flow_scaffold.dart';
import '../customer_demo.dart';

/// Notifications with an unread dot and Mark all read
/// (Stitch: customer, frame 17).
class NotificationsScreen extends StatefulWidget {
  const NotificationsScreen({super.key});

  @override
  State<NotificationsScreen> createState() => _NotificationsScreenState();
}

class _NotificationsScreenState extends State<NotificationsScreen> {
  bool _allRead = false;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;

    return FlowScaffold(
      title: AppStrings.notifications,
      actions: [
        TextButton(
          onPressed: _allRead ? null : () => setState(() => _allRead = true),
          child: const Text(AppStrings.markAllRead),
        ),
      ],
      body: CardList(
        children: [
          for (final item in CustomerDemo.notifications)
            ListTile(
              leading: CircleAvatar(
                backgroundColor: colors.secondaryContainer,
                foregroundColor: colors.onSecondaryContainer,
                child: Icon(item.icon),
              ),
              title: Text(item.title),
              subtitle: Text(item.when),
              trailing: item.unread && !_allRead
                  ? Semantics(label: AppStrings.unread, child: const Badge())
                  : null,
              onTap: () {},
            ),
        ],
      ),
    );
  }
}
