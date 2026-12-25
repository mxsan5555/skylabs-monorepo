import 'package:flutter/material.dart';

/// Icon with an M3 badge when [count] is above zero.
class BadgedIcon extends StatelessWidget {
  const BadgedIcon({super.key, required this.icon, this.count = 0});

  final IconData icon;
  final int count;

  @override
  Widget build(BuildContext context) {
    return Badge(
      isLabelVisible: count > 0,
      label: Text('$count'),
      child: Icon(icon),
    );
  }
}
