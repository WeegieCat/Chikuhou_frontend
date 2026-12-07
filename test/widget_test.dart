import 'package:challecara/views/widgets/common/custom_text_field.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('password input can toggle visibility', (tester) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: CustomTextField(
            label: 'Password',
            icon: Icons.lock,
            isPassword: true,
          ),
        ),
      ),
    );

    final field = find.byType(TextField);
    expect(tester.widget<TextField>(field).obscureText, isTrue);

    await tester.tap(find.byType(IconButton));
    await tester.pump();
    expect(tester.widget<TextField>(field).obscureText, isFalse);

    await tester.tap(find.byType(IconButton));
    await tester.pump();
    expect(tester.widget<TextField>(field).obscureText, isTrue);
  });
}
