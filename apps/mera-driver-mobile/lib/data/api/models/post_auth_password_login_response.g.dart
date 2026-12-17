// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_auth_password_login_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostAuthPasswordLoginResponse _$PostAuthPasswordLoginResponseFromJson(
  Map<String, dynamic> json,
) => PostAuthPasswordLoginResponse(
  data: json['data'] == null
      ? null
      : TokenPairResponse.fromJson(json['data'] as Map<String, dynamic>),
  error: json['error'] == null
      ? null
      : ErrorObject.fromJson(json['error'] as Map<String, dynamic>),
  meta: json['meta'] == null
      ? null
      : ResponseMeta.fromJson(json['meta'] as Map<String, dynamic>),
);

Map<String, dynamic> _$PostAuthPasswordLoginResponseToJson(
  PostAuthPasswordLoginResponse instance,
) => <String, dynamic>{
  'data': instance.data,
  'error': instance.error,
  'meta': instance.meta,
};
