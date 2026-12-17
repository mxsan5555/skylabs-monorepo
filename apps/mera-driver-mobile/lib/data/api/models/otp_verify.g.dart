// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'otp_verify.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OtpVerify _$OtpVerifyFromJson(Map<String, dynamic> json) => OtpVerify(
  identifier: json['identifier'] as String,
  otp: json['otp'] as String,
  portalContext: json['portalContext'] == null
      ? null
      : OtpVerifyPortalContext.fromJson(json['portalContext'] as String),
  purpose: json['purpose'] == null
      ? null
      : OtpPurpose.fromJson(json['purpose'] as String),
);

Map<String, dynamic> _$OtpVerifyToJson(OtpVerify instance) => <String, dynamic>{
  'identifier': instance.identifier,
  'otp': instance.otp,
  'portalContext': _$OtpVerifyPortalContextEnumMap[instance.portalContext],
  'purpose': _$OtpPurposeEnumMap[instance.purpose],
};

const _$OtpVerifyPortalContextEnumMap = {
  OtpVerifyPortalContext.customer: 'customer',
  OtpVerifyPortalContext.driver: 'driver',
  OtpVerifyPortalContext.staff: 'staff',
  OtpVerifyPortalContext.$unknown: r'$unknown',
};

const _$OtpPurposeEnumMap = {
  OtpPurpose.login: 'login',
  OtpPurpose.signup: 'signup',
  OtpPurpose.changePhone: 'change_phone',
  OtpPurpose.changeEmail: 'change_email',
  OtpPurpose.passwordReset: 'password_reset',
  OtpPurpose.$unknown: r'$unknown',
};
