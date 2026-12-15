// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'error_object.g.dart';

@JsonSerializable()
class ErrorObject {
  const ErrorObject({
    required this.code,
    required this.message,
    this.details,
  });
  
  factory ErrorObject.fromJson(Map<String, Object?> json) => _$ErrorObjectFromJson(json);
  
  final String code;
  final String message;
  final dynamic details;

  Map<String, Object?> toJson() => _$ErrorObjectToJson(this);
}
