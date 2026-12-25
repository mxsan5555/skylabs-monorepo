// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'password_login_portal_context.dart';

part 'password_login.g.dart';

@JsonSerializable()
class PasswordLogin {
  const PasswordLogin({
    required this.identifier,
    required this.password,
    this.portalContext,
  });
  
  factory PasswordLogin.fromJson(Map<String, Object?> json) => _$PasswordLoginFromJson(json);
  
  final String identifier;
  final String password;
  final PasswordLoginPortalContext? portalContext;

  Map<String, Object?> toJson() => _$PasswordLoginToJson(this);
}
