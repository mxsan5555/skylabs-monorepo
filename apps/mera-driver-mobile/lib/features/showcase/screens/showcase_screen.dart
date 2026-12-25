import 'package:flutter/material.dart';

/// A single-page gallery of Flutter Material 3 components.
///
/// Grouped to mirror the Material 3 component catalog
/// (https://m3.material.io/components). Use it as a living reference when
/// building new screens so every widget stays theme-token driven and
/// works in both light and dark mode.
class ShowcaseScreen extends StatefulWidget {
  const ShowcaseScreen({super.key});

  @override
  State<ShowcaseScreen> createState() => _ShowcaseScreenState();
}

class _ShowcaseScreenState extends State<ShowcaseScreen> {
  // Selection / input state used across the demos.
  bool _checkbox = true;
  bool _checkboxTile = false;
  bool _switchValue = true;
  bool _switchTile = false;
  double _slider = 40;
  RangeValues _range = const RangeValues(20, 70);
  final Set<String> _filters = {'Sedan'};
  int _choice = 0;
  int _radio = 1;
  int _drawerIndex = 0;
  String _segment = 'Mobile';
  Set<String> _segments = {'Day'};
  DateTime? _date;
  TimeOfDay? _time;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('All Components Showcase')),
      drawer: NavigationDrawer(
        selectedIndex: _drawerIndex,
        onDestinationSelected: (i) {
          setState(() => _drawerIndex = i);
          Navigator.of(context).pop();
        },
        children: const [
          Padding(
            padding: EdgeInsets.fromLTRB(28, 16, 16, 10),
            child: Text('Navigation drawer'),
          ),
          NavigationDrawerDestination(
            icon: Icon(Icons.home_outlined),
            selectedIcon: Icon(Icons.home),
            label: Text('Home'),
          ),
          NavigationDrawerDestination(
            icon: Icon(Icons.star_border),
            selectedIcon: Icon(Icons.star),
            label: Text('Favorites'),
          ),
          NavigationDrawerDestination(
            icon: Icon(Icons.settings_outlined),
            selectedIcon: Icon(Icons.settings),
            label: Text('Settings'),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 32),
        children: [
          _appBars(),
          _badges(),
          _buttons(),
          _cards(),
          _carousel(),
          _checkboxes(),
          _chips(),
          _dateTimePickers(context),
          _dialogs(context),
          _dividers(),
          _lists(),
          _progress(),
          _menus(),
          _navigation(),
          _radios(),
          _search(),
          _sheets(context),
          _sliders(),
          _snackbar(context),
          _switches(),
          _tabs(),
          _textFields(),
          _toolbars(),
          _tooltips(),
        ],
      ),
    );
  }

  // ── App bars ────────────────────────────────────────────────────────────────
  Widget _appBars() => _Section(
    title: 'App bars',
    child: Column(
      children: [
        ClipRRect(
          borderRadius: BorderRadius.circular(12),
          child: AppBar(
            primary: false,
            automaticallyImplyLeading: false,
            leading: const Icon(Icons.menu),
            title: const Text('Small app bar'),
            actions: const [
              Icon(Icons.search),
              SizedBox(width: 12),
              Icon(Icons.more_vert),
              SizedBox(width: 8),
            ],
          ),
        ),
        const SizedBox(height: 12),
        ClipRRect(
          borderRadius: BorderRadius.circular(12),
          child: AppBar(
            primary: false,
            automaticallyImplyLeading: false,
            backgroundColor: Theme.of(context).colorScheme.primaryContainer,
            foregroundColor: Theme.of(context).colorScheme.onPrimaryContainer,
            leading: const Icon(Icons.arrow_back),
            title: const Text('Colored variant'),
            actions: const [Icon(Icons.favorite_border), SizedBox(width: 8)],
          ),
        ),
      ],
    ),
  );

  // ── Badges ──────────────────────────────────────────────────────────────────
  Widget _badges() => _Section(
    title: 'Badges',
    child: Wrap(
      spacing: 28,
      runSpacing: 12,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: const [
        Badge(child: Icon(Icons.notifications_outlined)),
        Badge(label: Text('3'), child: Icon(Icons.mail_outline)),
        Badge(label: Text('99+'), child: Icon(Icons.shopping_cart_outlined)),
        Badge(
          label: Text('New'),
          child: Padding(
            padding: EdgeInsets.symmetric(horizontal: 4),
            child: Text('Inbox'),
          ),
        ),
      ],
    ),
  );

  // ── Buttons ─────────────────────────────────────────────────────────────────
  Widget _buttons() => _Section(
    title: 'Buttons',
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Wrap(
          spacing: 12,
          runSpacing: 12,
          children: [
            ElevatedButton(onPressed: () {}, child: const Text('Elevated')),
            FilledButton(onPressed: () {}, child: const Text('Filled')),
            FilledButton.tonal(onPressed: () {}, child: const Text('Tonal')),
            OutlinedButton(onPressed: () {}, child: const Text('Outlined')),
            TextButton(onPressed: () {}, child: const Text('Text')),
            const FilledButton(onPressed: null, child: Text('Disabled')),
          ],
        ),
        const SizedBox(height: 12),
        Wrap(
          spacing: 12,
          runSpacing: 12,
          children: [
            FilledButton.icon(
              onPressed: () {},
              icon: const Icon(Icons.add),
              label: const Text('Icon'),
            ),
            OutlinedButton.icon(
              onPressed: () {},
              icon: const Icon(Icons.download),
              label: const Text('Download'),
            ),
            IconButton(
              onPressed: () {},
              icon: const Icon(Icons.favorite_border),
            ),
            IconButton.filled(onPressed: () {}, icon: const Icon(Icons.add)),
            IconButton.filledTonal(
              onPressed: () {},
              icon: const Icon(Icons.edit),
            ),
            IconButton.outlined(
              onPressed: () {},
              icon: const Icon(Icons.share),
            ),
          ],
        ),
        const SizedBox(height: 12),
        // Single choice (sign-in method) and multi choice (shifts).
        SegmentedButton<String>(
          segments: const [
            ButtonSegment(value: 'Mobile', label: Text('Mobile')),
            ButtonSegment(value: 'Email', label: Text('Email')),
          ],
          selected: {_segment},
          onSelectionChanged: (s) => setState(() => _segment = s.first),
        ),
        const SizedBox(height: 12),
        SegmentedButton<String>(
          multiSelectionEnabled: true,
          emptySelectionAllowed: true,
          segments: const [
            ButtonSegment(
              value: 'Morning',
              label: Text('Morning'),
              icon: Icon(Icons.wb_twilight),
            ),
            ButtonSegment(
              value: 'Day',
              label: Text('Day'),
              icon: Icon(Icons.wb_sunny_outlined),
            ),
            ButtonSegment(
              value: 'Night',
              label: Text('Night'),
              icon: Icon(Icons.nightlight_outlined),
            ),
          ],
          selected: _segments,
          onSelectionChanged: (s) => setState(() => _segments = s),
        ),
        const SizedBox(height: 12),
        FloatingActionButton.extended(
          onPressed: () {},
          icon: const Icon(Icons.navigation),
          label: const Text('Extended FAB'),
        ),
      ],
    ),
  );

  // ── Cards ───────────────────────────────────────────────────────────────────
  Widget _cards() => _Section(
    title: 'Cards',
    child: Row(
      children: [
        const Expanded(child: _CardSample(variant: 'Elevated')),
        const SizedBox(width: 12),
        const Expanded(child: _CardSample(variant: 'Filled')),
        const SizedBox(width: 12),
        const Expanded(child: _CardSample(variant: 'Outlined')),
      ],
    ),
  );

  // ── Carousel ────────────────────────────────────────────────────────────────
  Widget _carousel() => _Section(
    title: 'Carousel',
    child: SizedBox(
      height: 140,
      child: CarouselView(
        itemExtent: 180,
        shrinkExtent: 120,
        children: List.generate(6, (i) {
          final scheme = Theme.of(context).colorScheme;
          return ColoredBox(
            color: scheme.secondaryContainer,
            child: Center(
              child: Text(
                'Item ${i + 1}',
                style: TextStyle(color: scheme.onSecondaryContainer),
              ),
            ),
          );
        }),
      ),
    ),
  );

  // ── Checkbox ────────────────────────────────────────────────────────────────
  Widget _checkboxes() => _Section(
    title: 'Checkbox',
    child: Column(
      children: [
        Row(
          children: [
            Checkbox(
              value: _checkbox,
              onChanged: (v) => setState(() => _checkbox = v ?? false),
            ),
            const Checkbox(value: false, onChanged: null),
            Checkbox(value: null, tristate: true, onChanged: (_) {}),
          ],
        ),
        CheckboxListTile(
          contentPadding: EdgeInsets.zero,
          title: const Text('Checkbox list tile'),
          subtitle: const Text('Toggle with a full-width row'),
          value: _checkboxTile,
          onChanged: (v) => setState(() => _checkboxTile = v ?? false),
        ),
      ],
    ),
  );

  // ── Chips ───────────────────────────────────────────────────────────────────
  Widget _chips() => _Section(
    title: 'Chips',
    child: Wrap(
      spacing: 8,
      runSpacing: 8,
      children: [
        ActionChip(
          avatar: const Icon(Icons.add, size: 18),
          label: const Text('Action'),
          onPressed: () {},
        ),
        for (final label in const ['Sedan', 'SUV', 'Luxury'])
          FilterChip(
            label: Text(label),
            selected: _filters.contains(label),
            onSelected: (sel) => setState(() {
              sel ? _filters.add(label) : _filters.remove(label);
            }),
          ),
        for (var i = 0; i < 2; i++)
          ChoiceChip(
            label: Text('Choice ${i + 1}'),
            selected: _choice == i,
            onSelected: (_) => setState(() => _choice = i),
          ),
        InputChip(
          avatar: const CircleAvatar(child: Text('S')),
          label: const Text('Input chip'),
          onDeleted: () {},
        ),
      ],
    ),
  );

  // ── Date & time pickers ───────────────────────────────────────────────────────
  Widget _dateTimePickers(BuildContext context) => _Section(
    title: 'Date & time pickers',
    child: Wrap(
      spacing: 12,
      runSpacing: 12,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [
        OutlinedButton.icon(
          icon: const Icon(Icons.calendar_month),
          label: Text(
            _date == null
                ? 'Pick date'
                : '${_date!.day}/${_date!.month}/${_date!.year}',
          ),
          onPressed: () async {
            final now = DateTime.now();
            final picked = await showDatePicker(
              context: context,
              initialDate: now,
              firstDate: DateTime(now.year - 5),
              lastDate: DateTime(now.year + 5),
            );
            if (picked != null) setState(() => _date = picked);
          },
        ),
        OutlinedButton.icon(
          icon: const Icon(Icons.schedule),
          label: Text(_time == null ? 'Pick time' : _time!.format(context)),
          onPressed: () async {
            final picked = await showTimePicker(
              context: context,
              initialTime: TimeOfDay.now(),
            );
            if (picked != null) setState(() => _time = picked);
          },
        ),
      ],
    ),
  );

  // ── Dialogs ─────────────────────────────────────────────────────────────────
  Widget _dialogs(BuildContext context) => _Section(
    title: 'Dialogs',
    child: Wrap(
      spacing: 12,
      runSpacing: 12,
      children: [
        FilledButton.tonal(
          onPressed: () => showDialog<void>(
            context: context,
            builder: (ctx) => AlertDialog(
              icon: const Icon(Icons.info_outline),
              title: const Text('Alert dialog'),
              content: const Text('A basic Material 3 alert dialog.'),
              actions: [
                TextButton(
                  onPressed: () => Navigator.pop(ctx),
                  child: const Text('Cancel'),
                ),
                FilledButton(
                  onPressed: () => Navigator.pop(ctx),
                  child: const Text('OK'),
                ),
              ],
            ),
          ),
          child: const Text('Alert'),
        ),
        FilledButton.tonal(
          onPressed: () => showDialog<void>(
            context: context,
            builder: (ctx) => SimpleDialog(
              title: const Text('Simple dialog'),
              children: [
                SimpleDialogOption(
                  onPressed: () => Navigator.pop(ctx),
                  child: const Text('Option one'),
                ),
                SimpleDialogOption(
                  onPressed: () => Navigator.pop(ctx),
                  child: const Text('Option two'),
                ),
              ],
            ),
          ),
          child: const Text('Simple'),
        ),
        FilledButton.tonal(
          onPressed: () => showDialog<void>(
            context: context,
            builder: (ctx) => Dialog.fullscreen(
              child: Scaffold(
                appBar: AppBar(
                  title: const Text('Full-screen dialog'),
                  leading: IconButton(
                    icon: const Icon(Icons.close),
                    onPressed: () => Navigator.pop(ctx),
                  ),
                ),
                body: const Center(child: Text('Full-screen content')),
              ),
            ),
          ),
          child: const Text('Full-screen'),
        ),
      ],
    ),
  );

  // ── Divider ─────────────────────────────────────────────────────────────────
  Widget _dividers() => _Section(
    title: 'Divider',
    child: Column(
      children: [
        const Text('Above the divider'),
        const Divider(),
        const Text('Below the divider'),
        const SizedBox(height: 12),
        SizedBox(
          height: 40,
          child: Row(
            children: const [
              Expanded(child: Center(child: Text('Left'))),
              VerticalDivider(),
              Expanded(child: Center(child: Text('Right'))),
            ],
          ),
        ),
      ],
    ),
  );

  // ── Lists ───────────────────────────────────────────────────────────────────
  Widget _lists() => _Section(
    title: 'Lists',
    child: Column(
      children: [
        ListTile(
          leading: const CircleAvatar(child: Icon(Icons.person)),
          title: const Text('Single-line with avatar'),
          trailing: const Icon(Icons.chevron_right),
          onTap: () {},
        ),
        ListTile(
          leading: const Icon(Icons.map_outlined),
          title: const Text('Two-line list tile'),
          subtitle: const Text('Supporting text on the second line'),
          trailing: const Icon(Icons.more_vert),
          onTap: () {},
        ),
        const ExpansionTile(
          leading: Icon(Icons.expand_more),
          title: Text('Expansion tile'),
          children: [
            ListTile(title: Text('Hidden item one')),
            ListTile(title: Text('Hidden item two')),
          ],
        ),
      ],
    ),
  );

  // ── Loading & progress ───────────────────────────────────────────────────────
  Widget _progress() => _Section(
    title: 'Loading & progress',
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: const [
        Row(
          children: [
            CircularProgressIndicator(),
            SizedBox(width: 24),
            CircularProgressIndicator(value: 0.65),
          ],
        ),
        SizedBox(height: 20),
        LinearProgressIndicator(),
        SizedBox(height: 12),
        LinearProgressIndicator(value: 0.4),
      ],
    ),
  );

  // ── Menu ────────────────────────────────────────────────────────────────────
  Widget _menus() => _Section(
    title: 'Menu',
    child: Wrap(
      spacing: 12,
      runSpacing: 12,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [
        MenuAnchor(
          menuChildren: [
            MenuItemButton(
              onPressed: () {},
              leadingIcon: const Icon(Icons.copy),
              child: const Text('Copy'),
            ),
            MenuItemButton(
              onPressed: () {},
              leadingIcon: const Icon(Icons.share),
              child: const Text('Share'),
            ),
            MenuItemButton(
              onPressed: () {},
              leadingIcon: const Icon(Icons.delete),
              child: const Text('Delete'),
            ),
          ],
          builder: (context, controller, child) => FilledButton.tonal(
            onPressed: () =>
                controller.isOpen ? controller.close() : controller.open(),
            child: const Text('Menu anchor'),
          ),
        ),
        const DropdownMenu<String>(
          label: Text('Dropdown'),
          dropdownMenuEntries: [
            DropdownMenuEntry(value: 'one', label: 'One'),
            DropdownMenuEntry(value: 'two', label: 'Two'),
            DropdownMenuEntry(value: 'three', label: 'Three'),
          ],
        ),
        PopupMenuButton<String>(
          icon: const Icon(Icons.more_vert),
          itemBuilder: (_) => const [
            PopupMenuItem(value: 'a', child: Text('Popup item A')),
            PopupMenuItem(value: 'b', child: Text('Popup item B')),
          ],
        ),
      ],
    ),
  );

  // ── Navigation ────────────────────────────────────────────────────────────────
  Widget _navigation() => _Section(
    title: 'Navigation',
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const _NavBarDemo(),
        const SizedBox(height: 16),
        SizedBox(
          height: 240,
          child: ClipRRect(
            borderRadius: BorderRadius.circular(12),
            child: const _NavRailDemo(),
          ),
        ),
        const SizedBox(height: 12),
        Builder(
          builder: (context) => OutlinedButton.icon(
            icon: const Icon(Icons.menu_open),
            label: const Text('Open navigation drawer'),
            onPressed: () => Scaffold.of(context).openDrawer(),
          ),
        ),
      ],
    ),
  );

  // ── Radio button ────────────────────────────────────────────────────────────
  Widget _radios() => _Section(
    title: 'Radio button',
    child: RadioGroup<int>(
      groupValue: _radio,
      onChanged: (v) => setState(() => _radio = v ?? 0),
      child: Column(
        children: [
          Row(children: [for (var i = 0; i < 3; i++) Radio<int>(value: i)]),
          const RadioListTile<int>(
            contentPadding: EdgeInsets.zero,
            title: Text('Radio list tile'),
            value: 1,
          ),
        ],
      ),
    ),
  );

  // ── Search ──────────────────────────────────────────────────────────────────
  Widget _search() => _Section(
    title: 'Search',
    child: SearchAnchor.bar(
      barHintText: 'Search anything',
      suggestionsBuilder: (context, controller) {
        final query = controller.text.toLowerCase();
        final all = ['Airport', 'Downtown', 'Hotel', 'Station', 'Mall'];
        return [
          for (final item in all.where((e) => e.toLowerCase().contains(query)))
            ListTile(
              leading: const Icon(Icons.place_outlined),
              title: Text(item),
              onTap: () => controller.closeView(item),
            ),
        ];
      },
    ),
  );

  // ── Sheets ──────────────────────────────────────────────────────────────────
  Widget _sheets(BuildContext context) => _Section(
    title: 'Sheets',
    child: Wrap(
      spacing: 12,
      runSpacing: 12,
      children: [
        FilledButton.tonal(
          onPressed: () => showModalBottomSheet<void>(
            context: context,
            showDragHandle: true,
            builder: (_) => const SizedBox(
              height: 200,
              child: Center(child: Text('Modal bottom sheet')),
            ),
          ),
          child: const Text('Bottom sheet'),
        ),
        FilledButton.tonal(
          onPressed: () => showModalBottomSheet<void>(
            context: context,
            showDragHandle: true,
            isScrollControlled: true,
            builder: (_) => DraggableScrollableSheet(
              expand: false,
              builder: (_, scrollController) => ListView.builder(
                controller: scrollController,
                itemCount: 30,
                itemBuilder: (_, i) => ListTile(title: Text('Row ${i + 1}')),
              ),
            ),
          ),
          child: const Text('Scrollable sheet'),
        ),
      ],
    ),
  );

  // ── Sliders ─────────────────────────────────────────────────────────────────
  Widget _sliders() => _Section(
    title: 'Sliders',
    child: Column(
      children: [
        Slider(
          value: _slider,
          max: 100,
          divisions: 10,
          label: _slider.round().toString(),
          onChanged: (v) => setState(() => _slider = v),
        ),
        RangeSlider(
          values: _range,
          max: 100,
          divisions: 10,
          labels: RangeLabels(
            _range.start.round().toString(),
            _range.end.round().toString(),
          ),
          onChanged: (v) => setState(() => _range = v),
        ),
      ],
    ),
  );

  // ── Snackbar ────────────────────────────────────────────────────────────────
  Widget _snackbar(BuildContext context) => _Section(
    title: 'Snackbar',
    child: Wrap(
      spacing: 12,
      runSpacing: 12,
      children: [
        FilledButton.tonal(
          onPressed: () => ScaffoldMessenger.of(
            context,
          ).showSnackBar(const SnackBar(content: Text('Plain snackbar'))),
          child: const Text('Show snackbar'),
        ),
        FilledButton.tonal(
          onPressed: () => ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: const Text('Item archived'),
              action: SnackBarAction(label: 'Undo', onPressed: () {}),
            ),
          ),
          child: const Text('With action'),
        ),
      ],
    ),
  );

  // ── Switch ──────────────────────────────────────────────────────────────────
  Widget _switches() => _Section(
    title: 'Switch',
    child: Column(
      children: [
        Row(
          children: [
            Switch(
              value: _switchValue,
              onChanged: (v) => setState(() => _switchValue = v),
            ),
            const SizedBox(width: 16),
            Switch(
              value: _switchValue,
              thumbIcon: WidgetStateProperty.resolveWith(
                (states) => Icon(
                  states.contains(WidgetState.selected)
                      ? Icons.check
                      : Icons.close,
                ),
              ),
              onChanged: (v) => setState(() => _switchValue = v),
            ),
            const SizedBox(width: 16),
            const Switch(value: false, onChanged: null),
          ],
        ),
        SwitchListTile(
          contentPadding: EdgeInsets.zero,
          title: const Text('Switch list tile'),
          value: _switchTile,
          onChanged: (v) => setState(() => _switchTile = v),
        ),
      ],
    ),
  );

  // ── Tabs ────────────────────────────────────────────────────────────────────
  Widget _tabs() => _Section(
    title: 'Tabs',
    child: DefaultTabController(
      length: 3,
      child: SizedBox(
        height: 160,
        child: Column(
          children: const [
            TabBar(
              tabs: [
                Tab(icon: Icon(Icons.directions_car), text: 'Rides'),
                Tab(icon: Icon(Icons.history), text: 'History'),
                Tab(icon: Icon(Icons.star), text: 'Saved'),
              ],
            ),
            Expanded(
              child: TabBarView(
                children: [
                  Center(child: Text('Rides tab')),
                  Center(child: Text('History tab')),
                  Center(child: Text('Saved tab')),
                ],
              ),
            ),
          ],
        ),
      ),
    ),
  );

  // ── Text fields ───────────────────────────────────────────────────────────────
  Widget _textFields() => _Section(
    title: 'Text fields',
    child: Column(
      children: const [
        TextField(
          decoration: InputDecoration(
            filled: true,
            labelText: 'Filled',
            hintText: 'Filled text field',
            prefixIcon: Icon(Icons.person_outline),
          ),
        ),
        SizedBox(height: 12),
        TextField(
          decoration: InputDecoration(
            border: OutlineInputBorder(),
            labelText: 'Outlined',
            suffixIcon: Icon(Icons.clear),
          ),
        ),
        SizedBox(height: 12),
        TextField(
          obscureText: true,
          decoration: InputDecoration(
            border: OutlineInputBorder(),
            labelText: 'Password',
            helperText: 'Obscured input',
          ),
        ),
        SizedBox(height: 12),
        TextField(
          decoration: InputDecoration(
            border: OutlineInputBorder(),
            labelText: 'With error',
            errorText: 'This field is required',
          ),
        ),
      ],
    ),
  );

  // ── Toolbars ────────────────────────────────────────────────────────────────
  Widget _toolbars() => _Section(
    title: 'Toolbars',
    child: Column(
      children: [
        ClipRRect(
          borderRadius: BorderRadius.circular(12),
          child: BottomAppBar(
            child: Row(
              children: [
                IconButton(onPressed: () {}, icon: const Icon(Icons.menu)),
                IconButton(onPressed: () {}, icon: const Icon(Icons.search)),
                IconButton(
                  onPressed: () {},
                  icon: const Icon(Icons.favorite_border),
                ),
                const Spacer(),
                FloatingActionButton.small(
                  onPressed: () {},
                  child: const Icon(Icons.add),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),
        Card.filled(
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 2),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceEvenly,
              children: [
                IconButton(
                  onPressed: () {},
                  icon: const Icon(Icons.format_bold),
                ),
                IconButton(
                  onPressed: () {},
                  icon: const Icon(Icons.format_italic),
                ),
                IconButton(
                  onPressed: () {},
                  icon: const Icon(Icons.format_underlined),
                ),
                IconButton(onPressed: () {}, icon: const Icon(Icons.link)),
              ],
            ),
          ),
        ),
      ],
    ),
  );

  // ── Tooltips ────────────────────────────────────────────────────────────────
  Widget _tooltips() => _Section(
    title: 'Tooltips',
    child: Wrap(
      spacing: 20,
      runSpacing: 12,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [
        Tooltip(
          message: 'Long-press or hover me',
          child: IconButton(
            onPressed: () {},
            icon: const Icon(Icons.info_outline),
          ),
        ),
        const Tooltip(
          message: 'Wraps any widget',
          child: Chip(label: Text('Hover this chip')),
        ),
      ],
    ),
  );
}

// ── Shared section wrapper ─────────────────────────────────────────────────────

class _Section extends StatelessWidget {
  final String title;
  final Widget child;

  const _Section({required this.title, required this.child});

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;
    return Padding(
      padding: const EdgeInsets.only(bottom: 24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.only(bottom: 12, left: 4),
            child: Text(
              title,
              style: textTheme.titleLarge?.copyWith(
                fontWeight: FontWeight.bold,
              ),
            ),
          ),
          Card.outlined(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: SizedBox(width: double.infinity, child: child),
            ),
          ),
        ],
      ),
    );
  }
}

class _CardSample extends StatelessWidget {
  final String variant;
  const _CardSample({required this.variant});

  @override
  Widget build(BuildContext context) {
    final content = Padding(
      padding: const EdgeInsets.all(12),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Icon(Icons.style_outlined),
          const SizedBox(height: 8),
          Text(variant, style: const TextStyle(fontWeight: FontWeight.bold)),
        ],
      ),
    );
    return switch (variant) {
      'Filled' => Card.filled(child: content),
      'Outlined' => Card.outlined(child: content),
      _ => Card(child: content),
    };
  }
}

// Isolated state so the demo navigation bar/rail don't rebuild the whole page.

class _NavBarDemo extends StatefulWidget {
  const _NavBarDemo();
  @override
  State<_NavBarDemo> createState() => _NavBarDemoState();
}

class _NavBarDemoState extends State<_NavBarDemo> {
  int _index = 0;
  @override
  Widget build(BuildContext context) {
    return ClipRRect(
      borderRadius: BorderRadius.circular(12),
      child: NavigationBar(
        selectedIndex: _index,
        onDestinationSelected: (i) => setState(() => _index = i),
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.home_outlined),
            selectedIcon: Icon(Icons.home),
            label: 'Home',
          ),
          NavigationDestination(
            icon: Icon(Icons.explore_outlined),
            selectedIcon: Icon(Icons.explore),
            label: 'Explore',
          ),
          NavigationDestination(
            icon: Badge(
              label: Text('2'),
              child: Icon(Icons.notifications_outlined),
            ),
            selectedIcon: Icon(Icons.notifications),
            label: 'Alerts',
          ),
        ],
      ),
    );
  }
}

class _NavRailDemo extends StatefulWidget {
  const _NavRailDemo();
  @override
  State<_NavRailDemo> createState() => _NavRailDemoState();
}

class _NavRailDemoState extends State<_NavRailDemo> {
  int _index = 0;
  @override
  Widget build(BuildContext context) {
    return NavigationRail(
      selectedIndex: _index,
      onDestinationSelected: (i) => setState(() => _index = i),
      labelType: NavigationRailLabelType.all,
      destinations: const [
        NavigationRailDestination(
          icon: Icon(Icons.home_outlined),
          selectedIcon: Icon(Icons.home),
          label: Text('Home'),
        ),
        NavigationRailDestination(
          icon: Icon(Icons.search),
          selectedIcon: Icon(Icons.search),
          label: Text('Search'),
        ),
        NavigationRailDestination(
          icon: Icon(Icons.person_outline),
          selectedIcon: Icon(Icons.person),
          label: Text('Profile'),
        ),
      ],
    );
  }
}
