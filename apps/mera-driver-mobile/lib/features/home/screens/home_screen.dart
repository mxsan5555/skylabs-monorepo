import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int _tripType = 0; // 0 = one way, 1 = round trip
  bool _pickupNow = true;
  final _pickupController = TextEditingController();
  final _dropoffController = TextEditingController();

  @override
  void dispose() {
    _pickupController.dispose();
    _dropoffController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;
    final textTheme = theme.textTheme;

    return SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // ── Header toolbar: menu · greeting · location · profile ──
          Row(
            children: [
              IconButton.filledTonal(
                onPressed: () {},
                icon: const Icon(Icons.menu_rounded),
                tooltip: 'Menu',
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Welcome',
                      style: textTheme.headlineMedium?.copyWith(
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    Text(
                      'Sandeep Upadhyay',
                      style: textTheme.titleMedium?.copyWith(
                        color: colorScheme.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
              ),
              IconButton.filledTonal(
                onPressed: () => context.go('/location'),
                icon: const Icon(Icons.location_on_outlined),
                tooltip: 'Location',
              ),
              const SizedBox(width: 8),
              IconButton.filledTonal(
                onPressed: () {},
                icon: const Icon(Icons.person_outline_rounded),
                tooltip: 'Profile',
              ),
            ],
          ),
          const SizedBox(height: 28),

          // ── Current location + change ──
          Row(
            children: [
              Icon(Icons.location_on, size: 18, color: colorScheme.onSurface),
              const SizedBox(width: 6),
              Text(
                'Philadelphia, US',
                style: textTheme.titleSmall?.copyWith(
                  fontWeight: FontWeight.bold,
                ),
              ),
              const SizedBox(width: 12),
              OutlinedButton(
                onPressed: () => context.go('/location'),
                child: const Text('Change location'),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Text(
            'Book a trusted driver, your way',
            style: textTheme.headlineSmall?.copyWith(
              fontWeight: FontWeight.bold,
            ),
          ),
          const SizedBox(height: 24),

          // ── Connected button group: One way / Round trip ──
          SizedBox(
            width: double.infinity,
            child: SegmentedButton<int>(
              segments: const [
                ButtonSegment(value: 0, label: Text('One way')),
                ButtonSegment(value: 1, label: Text('Round trip')),
              ],
              selected: {_tripType},
              showSelectedIcon: false,
              onSelectionChanged: (s) => setState(() => _tripType = s.first),
            ),
          ),
          const SizedBox(height: 12),

          // ── Pickup now / Schedule later ──
          Row(
            children: [
              _pickupNow
                  ? FilledButton.icon(
                      onPressed: () => setState(() => _pickupNow = true),
                      icon: const Icon(Icons.check),
                      label: const Text('Pickup now'),
                    )
                  : OutlinedButton.icon(
                      onPressed: () => setState(() => _pickupNow = true),
                      icon: const Icon(Icons.check),
                      label: const Text('Pickup now'),
                    ),
              const SizedBox(width: 12),
              _pickupNow
                  ? OutlinedButton.icon(
                      onPressed: () => setState(() => _pickupNow = false),
                      icon: const Icon(Icons.calendar_month_outlined),
                      label: const Text('Schedule later'),
                    )
                  : FilledButton.icon(
                      onPressed: () => setState(() => _pickupNow = false),
                      icon: const Icon(Icons.calendar_month_outlined),
                      label: const Text('Schedule later'),
                    ),
            ],
          ),
          const SizedBox(height: 20),

          // ── Pickup / dropoff text fields ──
          TextField(
            controller: _pickupController,
            decoration: const InputDecoration(
              hintText: 'Current location',
              filled: true,
              suffixIcon: Icon(Icons.location_on_outlined),
            ),
          ),
          const SizedBox(height: 8),
          TextField(
            controller: _dropoffController,
            decoration: const InputDecoration(
              hintText: 'Dropoff location',
              filled: true,
            ),
          ),
          const SizedBox(height: 20),

          // ── Find drivers ──
          Align(
            alignment: Alignment.centerLeft,
            child: FilledButton.icon(
              onPressed: () => context.go('/location'),
              icon: const Icon(Icons.search),
              label: const Text('Find drivers'),
              style: FilledButton.styleFrom(
                minimumSize: const Size(0, 56),
                padding: const EdgeInsets.symmetric(horizontal: 28),
              ),
            ),
          ),
          const SizedBox(height: 40),

          // ── Explore section ──
          Text(
            'Explore what you can do with Mera Driver',
            style: textTheme.headlineSmall?.copyWith(
              fontWeight: FontWeight.bold,
            ),
          ),
          const SizedBox(height: 20),
          IntrinsicHeight(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: const [
                Expanded(child: _ServiceCard()),
                SizedBox(width: 16),
                Expanded(child: _ServiceCard()),
              ],
            ),
          ),
          const SizedBox(height: 16),
          IntrinsicHeight(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: const [
                Expanded(child: _ServiceCard()),
                SizedBox(width: 16),
                Expanded(child: _ServiceCard()),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _ServiceCard extends StatelessWidget {
  const _ServiceCard();

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;
    final textTheme = theme.textTheme;

    return Card.outlined(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    'Short-Term',
                    style: textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ),
                Icon(
                  Icons.schedule_outlined,
                  size: 20,
                  color: colorScheme.onSurfaceVariant,
                ),
              ],
            ),
            const SizedBox(height: 12),
            Text(
              'Hourly (1–8 hrs), city errands, event drivers',
              style: textTheme.bodySmall?.copyWith(
                color: colorScheme.onSurfaceVariant,
              ),
            ),
            const SizedBox(height: 16),
            FilledButton.icon(
              onPressed: () {},
              icon: const Icon(Icons.arrow_forward, size: 18),
              label: const Text('Detail'),
            ),
          ],
        ),
      ),
    );
  }
}
