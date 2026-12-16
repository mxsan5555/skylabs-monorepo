// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_auth_password_reset_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostAuthPasswordResetResponse _$PostAuthPasswordResetResponseFromJson(
  Map<String, dynamic> json,
) => PostAuthPasswordResetResponse(
  data: json['data'] == null
      ? null
      : MessageResult.fromJson(json['data'] as Map<String, dynamic>),
  error: json['error'] == null
      ? null
      : ErrorObject.fromJson(json['error'] as Map<String, dynamic>),
  meta: json['meta'] == null
      ? null
      : ResponseMeta.fromJson(json['meta'] as Map<String, dynamic>),
);

Map<String, dynamic> _$PostAuthPasswordResetResponseToJson(
  PostAuthPasswordResetResponse instance,
) => <String, dynamic>{
  'data': instance.data,
  'error': instance.error,
  'meta': instance.meta,
};
