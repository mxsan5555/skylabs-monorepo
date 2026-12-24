import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/app_routes.dart';
import '../../../core/app_strings.dart';
import '../../../core/demo_data.dart';
import '../../../core/theme/app_tokens.dart';
import '../../../shared/widgets/card_list.dart';
import '../../../shared/widgets/flow_scaffold.dart';

/// Application (KYC) status as the API reports it.
enum KycStatus {
  submitted,
  underReview,
  changesRequested,
  approved,
  unapproved,
  pending,
}

enum _Progress { done, current, failed, todo }

/// Where the driver's application stands, and what to do next
/// (Stitch: driver-onboarding, frame 5; tones from the kyc-status spec).
class KycStatusScreen extends StatelessWidget {
  const KycStatusScreen({
    super.key,
    this.status = KycStatus.changesRequested,
    this.fixes = DemoData.kycFixes,
  });

  final KycStatus status;
  final List<String> fixes;

  bool get _needsFix =>
      status == KycStatus.changesRequested || status == KycStatus.pending;

  /// Submitted, In review, Decision.
  List<_Progress> get _progress => switch (status) {
    KycStatus.submitted => [_Progress.done, _Progress.todo, _Progress.todo],
    KycStatus.underReview ||
    KycStatus.pending => [_Progress.done, _Progress.current, _Progress.todo],
    KycStatus.changesRequested ||
    KycStatus.unapproved => [_Progress.done, _Progress.done, _Progress.failed],
    KycStatus.approved => [_Progress.done, _Progress.done, _Progress.done],
  };

  String? get _decisionTag => switch (status) {
    KycStatus.changesRequested => AppStrings.changesNeeded,
    KycStatus.unapproved => AppStrings.notApproved,
    KycStatus.approved => AppStrings.approved,
    _ => null,
  };

  @override
  Widget build(BuildContext context) {
    final steps = [
      AppStrings.kycSubmitted,
      AppStrings.kycInReview,
      AppStrings.kycDecision,
    ];
    final progress = _progress;

    return FlowScaffold(
      title: AppStrings.application,
      showBack: false,
      body: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _StatusCard(status: status),
          const SizedBox(height: AppSpacing.groupGap),
          CardList(
            children: [
              for (var i = 0; i < steps.length; i++)
                _ProgressTile(
                  label: steps[i],
                  progress: progress[i],
                  tag: i == steps.length - 1 ? _decisionTag : null,
                ),
            ],
          ),
          if (status == KycStatus.changesRequested && fixes.isNotEmpty) ...[
            const SizedBox(height: AppSpacing.groupGap),
            CardList(
              title: AppStrings.toFix,
              children: [
                for (final fix in fixes)
                  ListTile(
                    leading: Icon(
                      Icons.error_outline,
                      color: Theme.of(context).colorScheme.error,
                    ),
                    title: Text(fix),
                    trailing: const Icon(Icons.chevron_right),
                    onTap: () => context.push(AppRoutes.onboardingDocuments),
                  ),
              ],
            ),
          ],
        ],
      ),
      footer: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (_needsFix)
            FilledButton(
              onPressed: () => context.push(AppRoutes.onboardingDocuments),
              child: const Text(AppStrings.fixAndResubmit),
            ),
          if (status == KycStatus.approved)
            FilledButton(
              onPressed: () => context.go(AppRoutes.driverHome),
              child: const Text(AppStrings.goToHome),
            ),
          const SizedBox(height: AppSpacing.groupInner),
          // Support screen is a later Stitch export.
          TextButton(
            onPressed: () {},
            child: const Text(AppStrings.contactSupport),
          ),
        ],
      ),
    );
  }
}

/// Status headline on the tone the spec gives each status.
class _StatusCard extends StatelessWidget {
  const _StatusCard({required this.status});

  final KycStatus status;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final (Color background, Color foreground) = switch (status) {
      KycStatus.submitted => (colors.surfaceContainer, colors.onSurface),
      KycStatus.underReview => (
        colors.secondaryContainer,
        colors.onSecondaryContainer,
      ),
      KycStatus.changesRequested || KycStatus.pending => (
        colors.tertiaryContainer,
        colors.onTertiaryContainer,
      ),
      KycStatus.approved => (
        colors.primaryContainer,
        colors.onPrimaryContainer,
      ),
      KycStatus.unapproved => (colors.errorContainer, colors.onErrorContainer),
    };
    final (IconData icon, String title, String body) = switch (status) {
      KycStatus.submitted => (
        Icons.send_outlined,
        AppStrings.kycSubmittedTitle,
        AppStrings.kycSubmittedBody,
      ),
      KycStatus.underReview => (
        Icons.hourglass_top,
        AppStrings.kycReviewTitle,
        AppStrings.kycReviewBody,
      ),
      KycStatus.changesRequested => (
        Icons.edit_document,
        AppStrings.kycChangesTitle,
        AppStrings.kycChangesBody,
      ),
      KycStatus.approved => (
        Icons.verified_outlined,
        AppStrings.kycApprovedTitle,
        AppStrings.kycApprovedBody,
      ),
      KycStatus.unapproved => (
        Icons.block,
        AppStrings.kycRejectedTitle,
        '${DemoData.kycRejectionReason}. ${AppStrings.feeNotRefunded}.',
      ),
      KycStatus.pending => (
        Icons.upload_file,
        AppStrings.kycPendingTitle,
        DemoData.kycMissingDocument,
      ),
    };

    return Card.filled(
      margin: EdgeInsets.zero,
      color: background,
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.groupGap),
        child: Semantics(
          liveRegion: true,
          container: true,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Icon(icon, size: AppSizes.emptyStateIcon, color: foreground),
              const SizedBox(height: AppSpacing.groupInner),
              Semantics(
                header: true,
                child: Text(
                  title,
                  style: theme.textTheme.titleLarge?.copyWith(
                    color: foreground,
                  ),
                ),
              ),
              const SizedBox(height: 4),
              Text(
                body,
                style: theme.textTheme.bodyMedium?.copyWith(color: foreground),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _ProgressTile extends StatelessWidget {
  const _ProgressTile({required this.label, required this.progress, this.tag});

  final String label;
  final _Progress progress;
  final String? tag;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final failed = progress == _Progress.failed;
    final current = progress == _Progress.current || failed;

    final Widget leading = switch (progress) {
      _Progress.done => const StepStatusIcon(done: true),
      _Progress.current => Icon(
        Icons.radio_button_checked,
        color: colors.primary,
      ),
      _Progress.failed => Icon(Icons.radio_button_checked, color: colors.error),
      _Progress.todo => const StepStatusIcon(done: false),
    };

    Widget? trailing;
    if (tag != null) {
      trailing = Chip(
        label: Text(tag!),
        side: BorderSide.none,
        backgroundColor: failed
            ? colors.errorContainer
            : colors.primaryContainer,
        labelStyle: theme.textTheme.labelMedium?.copyWith(
          color: failed ? colors.onErrorContainer : colors.onPrimaryContainer,
        ),
      );
    } else if (progress == _Progress.done) {
      trailing = Text(
        AppStrings.done,
        style: theme.textTheme.labelMedium?.copyWith(color: colors.primary),
      );
    }

    return ListTile(
      leading: leading,
      title: Text(
        label,
        style: current
            ? theme.textTheme.titleMedium
            : theme.textTheme.bodyMedium,
      ),
      trailing: trailing,
    );
  }
}
