// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'message_result.dart';
import 'error_object.dart';
import 'response_meta.dart';

part 'post_auth_password_set_response.g.dart';

@JsonSerializable()
class PostAuthPasswordSetResponse {
  const PostAuthPasswordSetResponse({
    required this.data,
    required this.error,
    this.meta,
  });
  
  factory PostAuthPasswordSetResponse.fromJson(Map<String, Object?> json) => _$PostAuthPasswordSetResponseFromJson(json);
  
  final MessageResult? data;
  final ErrorObject? error;
  final ResponseMeta? meta;

  Map<String, Object?> toJson() => _$PostAuthPasswordSetResponseToJson(this);
}
