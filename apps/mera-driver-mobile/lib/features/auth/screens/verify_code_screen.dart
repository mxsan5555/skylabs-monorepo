import 'dart:async';

import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/app_routes.dart';
import '../../../core/app_strings.dart';
import '../../../core/demo_data.dart';
import '../../../core/format.dart';
import '../../../core/theme/app_tokens.dart';
import '../../../shared/widgets/flow_scaffold.dart';
import '../../../shared/widgets/inline_alert.dart';
import '../../../shared/widgets/otp_code_field.dart';
import '../../../shared/widgets/screen_heading.dart';

enum VerifyCodeStatus { idle, incorrect, expired }

/// Enter the 6 digit code (Stitch: verify_code, verify_code_incorrect_otp,
/// verify_code_request_new_otp).
class VerifyCodeScreen extends StatefulWidget {
  const VerifyCodeScreen({
    super.key,
    required this.contact,
    this.initialStatus = VerifyCodeStatus.idle,
    this.initialCode = '',
    this.attemptsLeft = DemoData.otpAttemptsLeft,
  });

  static const codeLength = 6;
  static const resendSeconds = 30;

  final String contact;
  final VerifyCodeStatus initialStatus;
  final String initialCode;
  final int attemptsLeft;

  @override
  State<VerifyCodeScreen> createState() => _VerifyCodeScreenState();
}

class _VerifyCodeScreenState extends State<VerifyCodeScreen> {
  late VerifyCodeStatus _status = widget.initialStatus;
  late String _code = widget.initialCode;
  int _secondsLeft = 0;
  Timer? _timer;

  // Remounts the code field when a new code is requested.
  int _fieldGeneration = 0;

  @override
  void initState() {
    super.initState();
    if (_status == VerifyCodeStatus.idle) _startCountdown();
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  void _startCountdown() {
    _timer?.cancel();
    _secondsLeft = VerifyCodeScreen.resendSeconds;
    _timer = Timer.periodic(const Duration(seconds: 1), (timer) {
      setState(() => _secondsLeft--);
      if (_secondsLeft <= 0) timer.cancel();
    });
  }

  void _requestNewCode() {
    setState(() {
      _status = VerifyCodeStatus.idle;
      _code = '';
      _fieldGeneration++;
      _startCountdown();
    });
  }

  void _onCodeChanged(String code) {
    setState(() {
      _code = code;
      if (_status == VerifyCodeStatus.incorrect) {
        _status = VerifyCodeStatus.idle;
      }
    });
  }

  String get _countdown => formatClock(_secondsLeft);

  @override
  Widget build(BuildContext context) {
    final expired = _status == VerifyCodeStatus.expired;
    final codeComplete = _code.length == VerifyCodeScreen.codeLength;

    return FlowScaffold(
      body: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          ScreenHeading(
            title: AppStrings.verifyTitle,
            subtitle: Wrap(
              crossAxisAlignment: WrapCrossAlignment.center,
              spacing: AppSpacing.groupInner,
              children: [
                Text(AppStrings.sentTo(widget.contact)),
                TextButton(
                  onPressed: () => Navigator.maybePop(context),
                  child: const Text(AppStrings.change),
                ),
              ],
            ),
          ),
          const SizedBox(height: AppSpacing.sectionGap),
          OtpCodeField(
            key: ValueKey(_fieldGeneration),
            groupLabel: AppStrings.codeGroupLabel,
            digitLabel: AppStrings.digitLabel,
            length: VerifyCodeScreen.codeLength,
            initialCode: _code,
            hasError: _status == VerifyCodeStatus.incorrect,
            enabled: !expired,
            autofocus: _status == VerifyCodeStatus.idle,
            onChanged: _onCodeChanged,
          ),
          const SizedBox(height: AppSpacing.groupGap),
          if (_status == VerifyCodeStatus.incorrect) ...[
            InlineAlert(message: AppStrings.incorrectCode(widget.attemptsLeft)),
            const SizedBox(height: AppSpacing.groupInner),
          ],
          if (expired)
            InlineAlert(
              title: AppStrings.codeExpiredTitle,
              message: AppStrings.codeExpiredBody(widget.contact),
            )
          else
            TextButton(
              onPressed: _secondsLeft > 0 ? null : _requestNewCode,
              child: Text(
                _secondsLeft > 0
                    ? AppStrings.resendIn(_countdown)
                    : AppStrings.resendCode,
              ),
            ),
        ],
      ),
      footer: expired
          ? FilledButton(
              onPressed: _requestNewCode,
              child: const Text(AppStrings.requestNewOtp),
            )
          : FilledButton(
              onPressed: codeComplete
                  ? () => context.go(AppRoutes.customerHome)
                  : null,
              child: const Text(AppStrings.verify),
            ),
    );
  }
}
