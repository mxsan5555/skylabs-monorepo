import 'package:flutter/material.dart';

import '../../core/theme/app_tokens.dart';

/// Filled card on a tone (a container colour role) with padded content.
class ToneCard extends StatelessWidget {
  const ToneCard({super.key, required this.color, required this.child});

  final Color color;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Card.filled(
      margin: EdgeInsets.zero,
      color: color,
      clipBehavior: Clip.antiAlias,
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.groupGap),
        child: child,
      ),
    );
  }
}

/// Small status tag (M3 chip without border) on a container colour pair.
class StatusChip extends StatelessWidget {
  const StatusChip({
    super.key,
    required this.label,
    required this.background,
    required this.foreground,
  });

  final String label;
  final Color background;
  final Color foreground;

  @override
  Widget build(BuildContext context) {
    return Chip(
      label: Text(label),
      side: BorderSide.none,
      visualDensity: VisualDensity.compact,
      backgroundColor: background,
      labelStyle: Theme.of(
        context,
      ).textTheme.labelMedium?.copyWith(color: foreground),
    );
  }
}

/// Value over a label, for stat rows (trips, hours, earned).
class StatTile extends StatelessWidget {
  const StatTile({
    super.key,
    required this.value,
    required this.label,
    this.color,
  });

  final String value;
  final String label;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final foreground = color ?? theme.colorScheme.onSurface;
    return MergeSemantics(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            value,
            style: theme.textTheme.titleLarge?.copyWith(color: foreground),
          ),
          Text(
            label,
            style: theme.textTheme.labelMedium?.copyWith(color: foreground),
          ),
        ],
      ),
    );
  }
}

/// Row of [count] filled stars out of [max], read as "{count} out of {max}".
class StarRating extends StatelessWidget {
  const StarRating({
    super.key,
    required this.count,
    required this.semanticLabel,
    this.max = 5,
  });

  final int count;
  final int max;
  final String semanticLabel;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Semantics(
      label: semanticLabel,
      excludeSemantics: true,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          for (var i = 0; i < max; i++)
            Icon(
              i < count ? Icons.star : Icons.star_border,
              size: AppSizes.brandIcon,
              color: i < count ? colors.primary : colors.outline,
            ),
        ],
      ),
    );
  }
}

/// Initial-letter avatar until the API sends a photo.
class PersonAvatar extends StatelessWidget {
  const PersonAvatar({super.key, required this.name, this.radius});

  final String name;
  final double? radius;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return CircleAvatar(
      radius: radius,
      backgroundColor: colors.secondaryContainer,
      foregroundColor: colors.onSecondaryContainer,
      child: Text(name.isEmpty ? '' : name.characters.first.toUpperCase()),
    );
  }
}

/// Customer row: avatar, first name, masked phone, call button.
class PersonTile extends StatelessWidget {
  const PersonTile({
    super.key,
    required this.name,
    required this.phone,
    required this.callTooltip,
    required this.onCall,
  });

  final String name;
  final String phone;
  final String callTooltip;
  final VoidCallback onCall;

  @override
  Widget build(BuildContext context) {
    return ListTile(
      contentPadding: EdgeInsets.zero,
      leading: PersonAvatar(name: name),
      title: Text(name),
      subtitle: Text(phone),
      trailing: IconButton.filledTonal(
        tooltip: callTooltip,
        icon: const Icon(Icons.call),
        onPressed: onCall,
      ),
    );
  }
}

/// Status chip, headline and an optional line under it (live-trip panels).
class StatusHeadline extends StatelessWidget {
  const StatusHeadline({
    super.key,
    required this.status,
    required this.headline,
    this.line,
  });

  final String status;
  final String headline;
  final String? line;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        StatusChip(
          label: status,
          background: colors.primaryContainer,
          foreground: colors.onPrimaryContainer,
        ),
        const SizedBox(height: AppSpacing.groupInner),
        Semantics(
          header: true,
          child: Text(headline, style: theme.textTheme.titleLarge),
        ),
        if (line != null)
          Text(
            line!,
            style: theme.textTheme.bodyMedium?.copyWith(
              color: colors.onSurfaceVariant,
            ),
          ),
      ],
    );
  }
}

/// Icon and one line in a tinted card (waiting time, notices).
class IconNote extends StatelessWidget {
  const IconNote({
    super.key,
    required this.icon,
    required this.text,
    this.color,
    this.onColor,
  });

  final IconData icon;
  final String text;
  final Color? color;
  final Color? onColor;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final foreground = onColor ?? colors.onSurfaceVariant;
    return ToneCard(
      color: color ?? colors.surfaceContainerHigh,
      child: Row(
        children: [
          Icon(icon, color: foreground),
          const SizedBox(width: AppSpacing.groupInner + 4),
          Expanded(
            child: Text(text, style: TextStyle(color: onColor)),
          ),
        ],
      ),
    );
  }
}
