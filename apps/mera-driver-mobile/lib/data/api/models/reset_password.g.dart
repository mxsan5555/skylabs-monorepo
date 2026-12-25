// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'reset_password.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ResetPassword _$ResetPasswordFromJson(Map<String, dynamic> json) =>
    ResetPassword(
      identifier: json['identifier'] as String,
      otp: json['otp'] as String,
      newPassword: json['newPassword'] as String,
      portalContext: json['portalContext'] == null
          ? null
          : ResetPasswordPortalContext.fromJson(
              json['portalContext'] as String,
            ),
    );

Map<String, dynamic> _$ResetPasswordToJson(
  ResetPassword instance,
) => <String, dynamic>{
  'identifier': instance.identifier,
  'otp': instance.otp,
  'portalContext': _$ResetPasswordPortalContextEnumMap[instance.portalContext],
  'newPassword': instance.newPassword,
};

const _$ResetPasswordPortalContextEnumMap = {
  ResetPasswordPortalContext.customer: 'customer',
  ResetPasswordPortalContext.driver: 'driver',
  ResetPasswordPortalContext.staff: 'staff',
  ResetPasswordPortalContext.$unknown: r'$unknown',
};
