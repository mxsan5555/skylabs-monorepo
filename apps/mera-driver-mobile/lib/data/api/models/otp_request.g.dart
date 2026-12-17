// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'otp_request.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OtpRequest _$OtpRequestFromJson(Map<String, dynamic> json) => OtpRequest(
  identifier: json['identifier'] as String,
  purpose: json['purpose'] == null
      ? null
      : OtpPurpose.fromJson(json['purpose'] as String),
);

Map<String, dynamic> _$OtpRequestToJson(OtpRequest instance) =>
    <String, dynamic>{
      'identifier': instance.identifier,
      'purpose': _$OtpPurposeEnumMap[instance.purpose],
    };

const _$OtpPurposeEnumMap = {
  OtpPurpose.login: 'login',
  OtpPurpose.signup: 'signup',
  OtpPurpose.changePhone: 'change_phone',
  OtpPurpose.changeEmail: 'change_email',
  OtpPurpose.passwordReset: 'password_reset',
  OtpPurpose.$unknown: r'$unknown',
};
