// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'set_password.g.dart';

@JsonSerializable()
class SetPassword {
  const SetPassword({
    required this.newPassword,
    this.currentPassword,
  });
  
  factory SetPassword.fromJson(Map<String, Object?> json) => _$SetPasswordFromJson(json);
  
  final String? currentPassword;
  final String newPassword;

  Map<String, Object?> toJson() => _$SetPasswordToJson(this);
}
