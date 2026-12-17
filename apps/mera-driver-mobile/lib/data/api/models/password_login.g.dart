// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'password_login.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PasswordLogin _$PasswordLoginFromJson(Map<String, dynamic> json) =>
    PasswordLogin(
      identifier: json['identifier'] as String,
      password: json['password'] as String,
      portalContext: json['portalContext'] == null
          ? null
          : PasswordLoginPortalContext.fromJson(
              json['portalContext'] as String,
            ),
    );

Map<String, dynamic> _$PasswordLoginToJson(
  PasswordLogin instance,
) => <String, dynamic>{
  'identifier': instance.identifier,
  'password': instance.password,
  'portalContext': _$PasswordLoginPortalContextEnumMap[instance.portalContext],
};

const _$PasswordLoginPortalContextEnumMap = {
  PasswordLoginPortalContext.customer: 'customer',
  PasswordLoginPortalContext.driver: 'driver',
  PasswordLoginPortalContext.staff: 'staff',
  PasswordLoginPortalContext.$unknown: r'$unknown',
};
