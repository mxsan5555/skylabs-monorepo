import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../core/theme/app_tokens.dart';

/// Row of single-digit outlined fields for a one-time code. Typing moves
/// forward, backspace on an empty cell moves back, and pasting a full code
/// fills every cell.
class OtpCodeField extends StatefulWidget {
  const OtpCodeField({
    super.key,
    required this.groupLabel,
    required this.digitLabel,
    this.length = 6,
    this.initialCode = '',
    this.hasError = false,
    this.enabled = true,
    this.autofocus = false,
    this.onChanged,
  });

  final String groupLabel;
  final String Function(int position) digitLabel;
  final int length;
  final String initialCode;
  final bool hasError;
  final bool enabled;
  final bool autofocus;
  final ValueChanged<String>? onChanged;

  @override
  State<OtpCodeField> createState() => _OtpCodeFieldState();
}

class _OtpCodeFieldState extends State<OtpCodeField> {
  late final List<TextEditingController> _controllers;
  late final List<FocusNode> _focusNodes;

  @override
  void initState() {
    super.initState();
    _controllers = List.generate(
      widget.length,
      (i) => TextEditingController(
        text: i < widget.initialCode.length ? widget.initialCode[i] : '',
      ),
    );
    _focusNodes = List.generate(
      widget.length,
      (i) => FocusNode(onKeyEvent: (_, event) => _onKey(i, event)),
    );
  }

  @override
  void didUpdateWidget(OtpCodeField oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (!widget.enabled && oldWidget.enabled) {
      for (final c in _controllers) {
        c.clear();
      }
    }
  }

  @override
  void dispose() {
    for (final c in _controllers) {
      c.dispose();
    }
    for (final f in _focusNodes) {
      f.dispose();
    }
    super.dispose();
  }

  String get _code => _controllers.map((c) => c.text).join();

  KeyEventResult _onKey(int index, KeyEvent event) {
    if (event is KeyDownEvent &&
        event.logicalKey == LogicalKeyboardKey.backspace &&
        _controllers[index].text.isEmpty &&
        index > 0) {
      _controllers[index - 1].clear();
      _focusNodes[index - 1].requestFocus();
      widget.onChanged?.call(_code);
      return KeyEventResult.handled;
    }
    return KeyEventResult.ignored;
  }

  void _onCellChanged(int index, String value) {
    if (value.length > 1) {
      // Paste or SMS autofill: spread the digits from this cell onward.
      final digits = value.split('');
      for (var i = 0; i < digits.length && index + i < widget.length; i++) {
        _controllers[index + i].text = digits[i];
      }
      final next = (index + digits.length).clamp(0, widget.length - 1);
      _focusNodes[next].requestFocus();
    } else if (value.isNotEmpty && index < widget.length - 1) {
      _focusNodes[index + 1].requestFocus();
    }
    widget.onChanged?.call(_code);
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final radius = BorderRadius.circular(AppRadius.card);
    final errorBorder = OutlineInputBorder(
      borderRadius: radius,
      borderSide: BorderSide(color: colors.error, width: 2),
    );

    return Semantics(
      container: true,
      label: widget.groupLabel,
      child: Row(
        children: [
          for (var i = 0; i < widget.length; i++) ...[
            if (i > 0) const SizedBox(width: AppSpacing.groupInner),
            Expanded(
              child: SizedBox(
                height: AppSizes.otpCellHeight,
                child: Semantics(
                  label: widget.digitLabel(i + 1),
                  child: TextField(
                    controller: _controllers[i],
                    focusNode: _focusNodes[i],
                    enabled: widget.enabled,
                    autofocus: widget.autofocus && i == 0,
                    textAlign: TextAlign.center,
                    textAlignVertical: TextAlignVertical.center,
                    keyboardType: TextInputType.number,
                    autofillHints: i == 0
                        ? const [AutofillHints.oneTimeCode]
                        : null,
                    inputFormatters: [
                      FilteringTextInputFormatter.digitsOnly,
                      LengthLimitingTextInputFormatter(widget.length),
                    ],
                    style: theme.textTheme.titleLarge,
                    expands: true,
                    maxLines: null,
                    decoration: InputDecoration(
                      contentPadding: EdgeInsets.zero,
                      border: OutlineInputBorder(borderRadius: radius),
                      enabledBorder: widget.hasError
                          ? errorBorder
                          : OutlineInputBorder(
                              borderRadius: radius,
                              borderSide: BorderSide(color: colors.outline),
                            ),
                      focusedBorder: widget.hasError
                          ? errorBorder
                          : OutlineInputBorder(
                              borderRadius: radius,
                              borderSide: BorderSide(
                                color: colors.primary,
                                width: 2,
                              ),
                            ),
                    ),
                    onChanged: (value) => _onCellChanged(i, value),
                  ),
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }
}
