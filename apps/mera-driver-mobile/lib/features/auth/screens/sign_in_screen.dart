import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:go_router/go_router.dart';

import '../../../core/app_assets.dart';
import '../../../core/app_routes.dart';
import '../../../core/app_strings.dart';
import '../../../core/theme/app_tokens.dart';
import '../../../shared/widgets/flow_scaffold.dart';
import '../../../shared/widgets/or_divider.dart';
import '../../../shared/widgets/screen_heading.dart';

enum SignInMethod { mobile, email }

/// Sign in or create account with a mobile number or email
/// (Stitch: sign_in, sign_in_error).
class SignInScreen extends StatefulWidget {
  const SignInScreen({
    super.key,
    this.initialValue = '',
    this.showErrorOnStart = false,
  });

  final String initialValue;

  /// Shows the validation error straight away (design review of the error).
  final bool showErrorOnStart;

  @override
  State<SignInScreen> createState() => _SignInScreenState();
}

class _SignInScreenState extends State<SignInScreen> {
  static const _mobileLength = 10;
  static final _emailPattern = RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$');

  late final TextEditingController _controller;
  final _focusNode = FocusNode();
  SignInMethod _method = SignInMethod.mobile;
  late bool _touched;

  @override
  void initState() {
    super.initState();
    _controller = TextEditingController(text: widget.initialValue);
    _touched = widget.showErrorOnStart;
    _focusNode.addListener(() {
      if (!_focusNode.hasFocus && _controller.text.isNotEmpty) {
        setState(() => _touched = true);
      }
    });
  }

  @override
  void dispose() {
    _controller.dispose();
    _focusNode.dispose();
    super.dispose();
  }

  bool get _isMobile => _method == SignInMethod.mobile;

  String get _value => _controller.text.trim();

  bool get _isValid => _isMobile
      ? _value.length == _mobileLength
      : _emailPattern.hasMatch(_value);

  String? get _errorText {
    if (!_touched || _isValid) return null;
    return _isMobile ? AppStrings.mobileError : AppStrings.emailError;
  }

  void _setMethod(SignInMethod method) {
    setState(() {
      _method = method;
      _touched = false;
      _controller.clear();
    });
  }

  void _sendCode() {
    final contact = _isMobile ? '${AppStrings.countryCode} $_value' : _value;
    context.push(AppRoutes.verifyCode, extra: contact);
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final error = _errorText;

    return FlowScaffold(
      body: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const ScreenHeading(
            title: AppStrings.signInTitle,
            subtitle: Text(AppStrings.signInSubtitle),
          ),
          const SizedBox(height: AppSpacing.sectionGap),
          Semantics(
            label: AppStrings.signInMethod,
            child: SegmentedButton<SignInMethod>(
              expandedInsets: EdgeInsets.zero,
              segments: const [
                ButtonSegment(
                  value: SignInMethod.mobile,
                  label: Text(AppStrings.mobile),
                ),
                ButtonSegment(
                  value: SignInMethod.email,
                  label: Text(AppStrings.email),
                ),
              ],
              selected: {_method},
              onSelectionChanged: (s) => _setMethod(s.first),
            ),
          ),
          const SizedBox(height: AppSpacing.groupGap),
          TextField(
            key: ValueKey(_method),
            controller: _controller,
            focusNode: _focusNode,
            keyboardType: _isMobile
                ? TextInputType.phone
                : TextInputType.emailAddress,
            autofillHints: [
              _isMobile
                  ? AutofillHints.telephoneNumberNational
                  : AutofillHints.email,
            ],
            inputFormatters: _isMobile
                ? [
                    FilteringTextInputFormatter.digitsOnly,
                    LengthLimitingTextInputFormatter(_mobileLength),
                  ]
                : null,
            textInputAction: TextInputAction.done,
            decoration: InputDecoration(
              labelText: _isMobile
                  ? AppStrings.mobileLabel
                  : AppStrings.emailLabel,
              hintText: _isMobile
                  ? AppStrings.mobileHint
                  : AppStrings.emailHint,
              prefixText: _isMobile ? '${AppStrings.countryCode} ' : null,
              helperText: _isMobile
                  ? AppStrings.mobileHelper
                  : AppStrings.emailHelper,
              errorText: error,
              suffixIcon: error == null
                  ? null
                  : Icon(Icons.error, color: colors.error),
            ),
            onChanged: (_) => setState(() {}),
            onSubmitted: (_) => setState(() => _touched = true),
          ),
          const SizedBox(height: AppSpacing.groupGap),
          FilledButton(
            onPressed: _isValid ? _sendCode : null,
            child: const Text(AppStrings.sendCode),
          ),
          const SizedBox(height: AppSpacing.sectionGap),
          const OrDivider(label: AppStrings.or),
          const SizedBox(height: AppSpacing.sectionGap),
          OutlinedButton.icon(
            onPressed: () => context.go(AppRoutes.customerHome),
            icon: SvgPicture.asset(
              AppAssets.googleLogo,
              width: AppSizes.brandIcon,
              height: AppSizes.brandIcon,
              excludeFromSemantics: true,
            ),
            label: const Text(AppStrings.continueWithGoogle),
          ),
        ],
      ),
      footer: _LegalLine(textTheme: theme.textTheme, colors: colors),
    );
  }
}

/// "By continuing, you agree to our Terms and Privacy". The two words link
/// to pages that are not built yet.
class _LegalLine extends StatelessWidget {
  const _LegalLine({required this.textTheme, required this.colors});

  final TextTheme textTheme;
  final ColorScheme colors;

  @override
  Widget build(BuildContext context) {
    final link = TextStyle(
      color: colors.primary,
      decoration: TextDecoration.underline,
      decorationColor: colors.primary,
    );
    return Text.rich(
      TextSpan(
        style: textTheme.labelMedium?.copyWith(color: colors.onSurfaceVariant),
        children: [
          const TextSpan(text: AppStrings.legalPrefix),
          TextSpan(text: AppStrings.terms, style: link),
          const TextSpan(text: AppStrings.legalJoin),
          TextSpan(text: AppStrings.privacy, style: link),
        ],
      ),
      textAlign: TextAlign.center,
    );
  }
}
