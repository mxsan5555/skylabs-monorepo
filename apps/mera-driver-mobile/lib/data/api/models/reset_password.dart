// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'reset_password_portal_context.dart';

part 'reset_password.g.dart';

@JsonSerializable()
class ResetPassword {
  const ResetPassword({
    required this.identifier,
    required this.otp,
    required this.newPassword,
    this.portalContext,
  });
  
  factory ResetPassword.fromJson(Map<String, Object?> json) => _$ResetPasswordFromJson(json);
  
  final String identifier;
  final String otp;
  final ResetPasswordPortalContext? portalContext;
  final String newPassword;

  Map<String, Object?> toJson() => _$ResetPasswordToJson(this);
}
