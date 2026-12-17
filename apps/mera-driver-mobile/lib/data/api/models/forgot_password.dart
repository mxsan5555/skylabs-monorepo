// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'forgot_password.g.dart';

@JsonSerializable()
class ForgotPassword {
  const ForgotPassword({
    required this.identifier,
  });
  
  factory ForgotPassword.fromJson(Map<String, Object?> json) => _$ForgotPasswordFromJson(json);
  
  final String identifier;

  Map<String, Object?> toJson() => _$ForgotPasswordToJson(this);
}
