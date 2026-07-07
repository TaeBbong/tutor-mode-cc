# Lesson 5 · Cancellation, Stale Responses, and Tests

## 목표

debounce로 요청 수를 줄여도, **경쟁 상태(race)**는 여전히 남습니다.
이번 레슨에서 (1) 오래된 응답이 최신 결과를 덮어쓰지 못하게 막고,
(2) 타이밍 로직을 **결정적으로(deterministically)** 테스트합니다.

## 왜 debounce만으로 부족한가

debounce는 요청 "빈도"를 줄이지만, 한 번 나간 요청들의 **도착 순서**는 보장하지 못합니다.
사용자가 `flut` → (멈칫) → `flutter`를 치면 두 요청이 나갈 수 있고,
느린 `flut` 응답이 빠른 `flutter` 응답보다 **늦게** 도착해 화면을 덮어쓸 수 있습니다.

## 해결: operation token 패턴 (이 repo에 이미 있음)

`lib/shared/pagination/paginated_notifier.dart`를 보세요:

```dart
Object? _operation;
...
final operation = _operation = Object();
final result = await fetchPage(value.page);
if (operation != _operation) return;   // 내가 최신이 아니면 결과 버림
```

각 검색마다 새 토큰(또는 증가하는 int sequence)을 발급하고, `await` 후
"내 토큰이 아직 최신인가?"를 확인한 뒤에만 상태를 반영하세요.
아니면 그 응답은 조용히 폐기합니다. 이 패턴을 `SearchViewModel.search`에 적용합니다.

## 결정적 타이밍 테스트: FakeAsync

`Timer` 기반 코드를 `Future.delayed`로 테스트하면 느리고 불안정합니다.
가상 시간을 직접 앞으로 돌리는 `fake_async`(또는 `package:clock`)를 씁니다:

```dart
import 'package:fake_async/fake_async.dart';
import 'package:test/test.dart'; // 또는 flutter_test

test('debouncer runs once for rapid calls', () {
  fakeAsync((async) {
    var count = 0;
    final d = Debouncer(const Duration(milliseconds: 300));
    d(() => count++);
    d(() => count++);
    d(() => count++);          // 빠르게 3번
    async.elapse(const Duration(milliseconds: 300));
    expect(count, 1);          // 마지막 하나만 실행
  });
});
```

## 이번 레슨에서 할 일

1. `SearchViewModel.search`에 stale 응답 방어(토큰/시퀀스)를 추가.
2. 테스트 2개 작성:
   - Debouncer가 빠른 연속 호출에서 콜백을 **정확히 1번** 실행 (가상 시간 사용).
   - 오래된 쿼리의 늦은 응답이 최신 상태를 덮어쓰지 **않음**.
3. `flutter test` 통과.

> `fake_async`가 없다면 `dev_dependencies`에 추가가 필요할 수 있습니다.
> pubspec 수정/`flutter pub get`/`flutter test`는 여러분 터미널에서 실행하세요 —
> 제 셸의 SDK가 다를 수 있습니다.

## 통과 기준 (checkpoint)

- stale 응답을 어떻게 감지하고 버리는지 설명한다.
- 가상 시간을 앞으로 돌려 debouncer가 1번 실행됨을 검증하는 테스트를 보여준다.
- `flutter test`가 통과한다.
