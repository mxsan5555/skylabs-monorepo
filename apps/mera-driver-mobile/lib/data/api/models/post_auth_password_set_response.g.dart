// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_auth_password_set_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostAuthPasswordSetResponse _$PostAuthPasswordSetResponseFromJson(
  Map<String, dynamic> json,
) => PostAuthPasswordSetResponse(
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

Map<String, dynamic> _$PostAuthPasswordSetResponseToJson(
  PostAuthPasswordSetResponse instance,
) => <String, dynamic>{
  'data': instance.data,
  'error': instance.error,
  'meta': instance.meta,
};
