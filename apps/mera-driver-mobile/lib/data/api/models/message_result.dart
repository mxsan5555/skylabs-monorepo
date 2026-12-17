// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'message_result.g.dart';

@JsonSerializable()
class MessageResult {
  const MessageResult({
    required this.message,
  });
  
  factory MessageResult.fromJson(Map<String, Object?> json) => _$MessageResultFromJson(json);
  
  final String message;

  Map<String, Object?> toJson() => _$MessageResultToJson(this);
}
