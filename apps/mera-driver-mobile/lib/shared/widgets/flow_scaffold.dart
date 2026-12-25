import 'dart:math';

import 'package:flutter/material.dart';

import '../../core/app_strings.dart';
import '../../core/layout/window_size.dart';
import '../../core/theme/app_tokens.dart';
import 'content_width.dart';

/// Frame for flow screens: small top app bar with a back arrow and optional
/// title, scrolling content, and either a [footer] held at the end of the
/// content or a [bottomBar] that stays pinned above the content (sticky).
class FlowScaffold extends StatelessWidget {
  const FlowScaffold({
    super.key,
    required this.body,
    this.title,
    this.actions,
    this.footer,
    this.bottomBar,
    this.showBack = true,
    this.closeIcon = false,
    this.centerBody = false,
    this.fullWidth = false,
  });

  final Widget body;
  final String? title;
  final List<Widget>? actions;
  final Widget? footer;
  final Widget? bottomBar;
  final bool showBack;

  /// Shows a close (✕) instead of the back arrow, for full-screen dialogs.
  final bool closeIcon;

  /// Centres a short body vertically (empty states).
  final bool centerBody;

  /// See [ContentWidth.fullWidth].
  final bool fullWidth;

  @override
  Widget build(BuildContext context) {
    final margin = WindowSize.of(context).margin;
    return Scaffold(
      appBar: AppBar(
        automaticallyImplyLeading: false,
        leading: showBack
            ? IconButton(
                icon: Icon(closeIcon ? Icons.close : Icons.arrow_back),
                tooltip: closeIcon ? AppStrings.close : AppStrings.back,
                onPressed: () => Navigator.maybePop(context),
              )
            : null,
        title: title == null ? null : Text(title!),
        actions: actions,
      ),
      body: SafeArea(
        bottom: bottomBar == null,
        // A scroll view whose content is at least one viewport tall: the
        // footer sits at the bottom when the content is short and follows
        // it when long. No intrinsic sizing, so wrapped chips measure right.
        child: LayoutBuilder(
          builder: (context, constraints) => SingleChildScrollView(
            child: ContentWidth(
              fullWidth: fullWidth,
              child: Padding(
                padding: EdgeInsets.fromLTRB(
                  margin,
                  AppSpacing.groupGap,
                  margin,
                  AppSpacing.sectionGap,
                ),
                child: ConstrainedBox(
                  constraints: BoxConstraints(
                    minHeight: max(
                      0,
                      constraints.maxHeight -
                          AppSpacing.groupGap -
                          AppSpacing.sectionGap,
                    ),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    mainAxisAlignment: footer != null
                        ? MainAxisAlignment.spaceBetween
                        : centerBody
                        ? MainAxisAlignment.center
                        : MainAxisAlignment.start,
                    children: [
                      body,
                      if (footer != null) ...[
                        const SizedBox(height: AppSpacing.sectionGap),
                        footer!,
                      ],
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
      bottomNavigationBar: bottomBar == null
          ? null
          : _StickyBar(margin: margin, child: bottomBar!),
    );
  }
}

/// Pinned action area under a divider, aligned with the content column.
class _StickyBar extends StatelessWidget {
  const _StickyBar({required this.margin, required this.child});

  final double margin;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      top: false,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Divider(height: 1),
          ContentWidth(
            child: Padding(
              padding: EdgeInsets.fromLTRB(
                margin,
                AppSpacing.groupInner + 4,
                margin,
                AppSpacing.sectionGap,
              ),
              child: child,
            ),
          ),
        ],
      ),
    );
  }
}
