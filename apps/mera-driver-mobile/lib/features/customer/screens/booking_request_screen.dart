import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/app_routes.dart';
import '../../../core/app_strings.dart';
import '../../../core/theme/app_tokens.dart';
import '../../../shared/widgets/card_list.dart';
import '../../../shared/widgets/chip_group_card.dart';
import '../../../shared/widgets/fare_breakdown.dart';
import '../../../shared/widgets/flow_scaffold.dart';
import '../../../shared/widgets/info_widgets.dart';
import '../../../shared/widgets/spaced_column.dart';
import '../customer_demo.dart';

/// Booking request to one driver: places, time, trip options, estimate
/// (Stitch: customer, frame 5).
class BookingRequestScreen extends StatefulWidget {
  const BookingRequestScreen({super.key, this.driver = CustomerDemo.suresh});

  final DriverListing driver;

  @override
  State<BookingRequestScreen> createState() => _BookingRequestScreenState();
}

class _BookingRequestScreenState extends State<BookingRequestScreen> {
  bool _scheduled = true;
  DateTime _when = DateTime(2026, 12, 22, 9);
  bool _ownVehicle = true;
  final _choices = {
    'shift': {'Morning'},
    'length': {'Hourly'},
    'way': {'One way'},
    'vehicle': {'Sedan'},
  };

  void _pick(String group, String value) =>
      setState(() => _choices[group] = {value});

  Future<void> _pickDate() async {
    final date = await showDatePicker(
      context: context,
      initialDate: _when,
      firstDate: DateTime(2026),
      lastDate: DateTime(2027, 12, 31),
    );
    if (date != null) {
      setState(() => _when = DateTime(date.year, date.month, date.day, 9));
    }
  }

  @override
  Widget build(BuildContext context) {
    final driver = widget.driver;
    final localizations = MaterialLocalizations.of(context);
    final whenText =
        '${localizations.formatMediumDate(_when)}, '
        '${localizations.formatTimeOfDay(TimeOfDay.fromDateTime(_when))}';

    ChipGroupCard group(String key, String title, List<String> options) =>
        ChipGroupCard(
          title: title,
          options: options,
          selected: _choices[key]!,
          onToggle: (v) => _pick(key, v),
          single: true,
        );

    return FlowScaffold(
      title: AppStrings.book(driver.firstName),
      body: SpacedColumn(
        children: [
          ListTile(
            contentPadding: EdgeInsets.zero,
            leading: PersonAvatar(name: driver.name),
            title: Text(driver.name),
            subtitle: Text(
              AppStrings.ratingWithCount(driver.rating, driver.ratingCount),
            ),
          ),
          CardList(
            children: [
              ListTile(
                leading: const Icon(Icons.trip_origin),
                title: Text(AppStrings.pickupLine(CustomerDemo.home)),
                trailing: const Icon(Icons.chevron_right),
                onTap: () {},
              ),
              ListTile(
                leading: const Icon(Icons.location_on_outlined),
                title: const Text(AppStrings.addDrop),
                trailing: const Icon(Icons.chevron_right),
                onTap: () {},
              ),
            ],
          ),
          Wrap(
            spacing: AppSpacing.groupInner,
            children: [
              ChoiceChip(
                label: const Text(AppStrings.rightNow),
                selected: !_scheduled,
                onSelected: (_) => setState(() => _scheduled = false),
              ),
              ChoiceChip(
                label: const Text(AppStrings.schedule),
                selected: _scheduled,
                onSelected: (_) => setState(() => _scheduled = true),
              ),
            ],
          ),
          if (_scheduled)
            CardList(
              children: [
                ListTile(
                  leading: const Icon(Icons.event),
                  title: Text(whenText),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: _pickDate,
                ),
              ],
            ),
          group(
            'shift',
            AppStrings.shift,
            AppStrings.filterShifts.take(2).toList(),
          ),
          group(
            'length',
            AppStrings.jobLength,
            AppStrings.filterLengths.take(2).toList(),
          ),
          group('way', AppStrings.tripWay, AppStrings.filterTripWays),
          group(
            'vehicle',
            AppStrings.vehicle,
            driver.vehicles.take(2).toList(),
          ),
          Card.filled(
            margin: EdgeInsets.zero,
            color: Theme.of(context).colorScheme.surfaceContainer,
            clipBehavior: Clip.antiAlias,
            child: SwitchListTile(
              title: const Text(AppStrings.useOwnVehicle),
              value: _ownVehicle,
              onChanged: (v) => setState(() => _ownVehicle = v),
            ),
          ),
          const TextField(
            minLines: 2,
            maxLines: 4,
            decoration: InputDecoration(
              labelText: AppStrings.notesForDriver,
              hintText: AppStrings.notesHint,
            ),
          ),
          const FareBreakdown(
            title: AppStrings.estimate,
            lines: CustomerDemo.estimateLines,
            note: AppStrings.finalFareNote,
          ),
        ],
      ),
      bottomBar: FilledButton(
        onPressed: () => context.push(AppRoutes.requestWaiting),
        child: const Text(AppStrings.sendRequest),
      ),
    );
  }
}
