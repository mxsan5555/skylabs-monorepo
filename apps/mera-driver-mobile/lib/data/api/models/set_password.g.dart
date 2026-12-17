// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'set_password.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

SetPassword _$SetPasswordFromJson(Map<String, dynamic> json) => SetPassword(
  newPassword: json['newPassword'] as String,
  currentPassword: json['currentPassword'] as String?,
);

Map<String, dynamic> _$SetPasswordToJson(SetPassword instance) =>
    <String, dynamic>{
      'currentPassword': instance.currentPassword,
      'newPassword': instance.newPassword,
    };
