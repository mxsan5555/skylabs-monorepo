import 'package:flutter/material.dart';

import '../../../core/app_assets.dart';
import '../../../core/app_strings.dart';
import '../../../core/layout/window_size.dart';
import '../../../core/theme/app_tokens.dart';

/// Main-screen top bar: menu button, then either the centred logo or a
/// screen [title], then [actions]. Without [onMenu] (permanent drawer on
/// wide windows) the menu button is left out.
class ShellTopBar extends StatelessWidget implements PreferredSizeWidget {
  const ShellTopBar({super.key, this.onMenu, this.title, this.actions});

  static const double _height = 64;

  final VoidCallback? onMenu;
  final String? title;
  final List<Widget>? actions;

  @override
  Size get preferredSize => const Size.fromHeight(_height);

  @override
  Widget build(BuildContext context) {
    final margin = WindowSize.of(context).margin;
    return AppBar(
      toolbarHeight: _height,
      automaticallyImplyLeading: false,
      leadingWidth: onMenu == null ? null : AppSizes.touchTarget + margin,
      leading: onMenu == null
          ? null
          : Padding(
              padding: EdgeInsets.only(left: margin),
              child: Center(
                child: ShellActionButton(
                  icon: Icons.menu,
                  tooltip: AppStrings.openMenu,
                  onPressed: onMenu!,
                ),
              ),
            ),
      centerTitle: title == null,
      titleSpacing: onMenu == null ? margin : null,
      title: title == null
          ? _Logo(dark: Theme.of(context).brightness == Brightness.dark)
          : Text(title!),
      actions: [
        ...?actions,
        SizedBox(width: margin),
      ],
    );
  }
}

/// Round icon button on `surfaceContainer`, used in the shell top bar.
class ShellActionButton extends StatelessWidget {
  const ShellActionButton({
    super.key,
    required this.icon,
    required this.tooltip,
    required this.onPressed,
  });

  final IconData icon;
  final String tooltip;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    return IconButton(
      style: IconButton.styleFrom(
        backgroundColor: Theme.of(context).colorScheme.surfaceContainer,
        minimumSize: const Size.square(AppSizes.touchTarget),
      ),
      tooltip: tooltip,
      icon: Icon(icon),
      onPressed: onPressed,
    );
  }
}

/// Black line-art logo symbol; inverted on dark surfaces so it stays visible.
class _Logo extends StatelessWidget {
  const _Logo({required this.dark});

  static const _invert = ColorFilter.matrix(<double>[
    -1, 0, 0, 0, 255, //
    0, -1, 0, 0, 255, //
    0, 0, -1, 0, 255, //
    0, 0, 0, 1, 0, //
  ]);

  final bool dark;

  @override
  Widget build(BuildContext context) {
    final image = Image.asset(
      AppAssets.logoSymbol,
      width: AppSizes.logo,
      height: AppSizes.logo,
      fit: BoxFit.contain,
      semanticLabel: AppStrings.appName,
    );
    return dark ? ColorFiltered(colorFilter: _invert, child: image) : image;
  }
}
