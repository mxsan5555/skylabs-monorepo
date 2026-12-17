// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'message_result.dart';
import 'error_object.dart';
import 'response_meta.dart';

part 'post_auth_password_reset_response.g.dart';

@JsonSerializable()
class PostAuthPasswordResetResponse {
  const PostAuthPasswordResetResponse({
    required this.data,
    required this.error,
    this.meta,
  });
  
  factory PostAuthPasswordResetResponse.fromJson(Map<String, Object?> json) => _$PostAuthPasswordResetResponseFromJson(json);
  
  final MessageResult? data;
  final ErrorObject? error;
  final ResponseMeta? meta;

  Map<String, Object?> toJson() => _$PostAuthPasswordResetResponseToJson(this);
}
