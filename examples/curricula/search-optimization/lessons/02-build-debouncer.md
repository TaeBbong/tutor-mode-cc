# Lesson 2 · Build a Reusable Debouncer

## 목표

특정 기능(검색)에 묶이지 않은 **재사용 가능한 `Debouncer`**를 `shared/`에 만듭니다.
이 프로젝트는 `shared/pagination/`처럼 도메인에 독립적인 primitive를 `shared/` 아래에 두는
컨벤션을 씁니다. 같은 결을 따라 `lib/shared/async/debouncer.dart`에 둡니다.

## 핵심 개념

디바운스의 심장은 `dart:async`의 `Timer` 하나입니다.

- `call()`이 호출되면 **이전에 예약된 Timer를 취소(cancel)** 하고,
- 새 `Timer(delay, callback)`을 예약합니다.
- 입력이 계속되면 매번 취소→재예약이 반복되어 콜백이 뒤로 밀립니다.
- 입력이 `delay`만큼 조용해지면 마지막 Timer가 살아남아 콜백이 **딱 한 번** 실행됩니다.

즉 "가장 최근 콜백만 살아남는다"가 본질입니다.

## 반드시 챙길 것: dispose

`Timer`는 화면이 사라진 뒤에도 살아서 콜백을 실행할 수 있습니다.
ViewModel/위젯이 dispose될 때 pending timer를 반드시 취소해야 콜백이 죽은 상태를
건드리지 않습니다. 그래서 `Debouncer`에 `dispose()`(또는 `cancel()`)를 노출합니다.
이 프로젝트가 `InfiniteScrollView.dispose()`에서 ViewModel을 dispose하는 것과 같은 이유입니다.

## 스케치 (직접 채워보세요)

인터페이스만 제시합니다. 구현은 여러분 몫입니다.

```dart
// lib/shared/async/debouncer.dart
import 'dart:async';

class Debouncer {
  Debouncer(this.delay);
  final Duration delay;
  Timer? _timer;

  void call(void Function() action) {
    // TODO: 이전 _timer를 취소하고, delay 후 action을 실행하는 새 Timer를 예약
  }

  void dispose() {
    // TODO: pending timer 취소
  }
}
```

> 생각해볼 점: `call`이라는 이름을 쓰면 인스턴스를 `debouncer(() {...})`처럼
> 함수처럼 호출할 수 있습니다(Dart의 `call` 메서드 규약). 꼭 이 이름일 필요는 없습니다.

## 이번 레슨에서 할 일

`Debouncer`를 완성하세요. 아직 검색과 연결하지 마세요 — 순수하게 재사용 가능한
타이밍 도구로만 유지합니다.

## 통과 기준 (checkpoint)

- 구현을 보여주고, **이전 timer를 취소하는 지점**을 지목할 수 있다.
- `call()`을 빠르게 여러 번 호출하면 이전 콜백들이 어떻게 되는지 설명할 수 있다.
- 위젯/ViewModel 생명주기에서 `dispose`가 왜 중요한지 설명할 수 있다.

> 검증: 다음 레슨에서 검색에 연결하고 `flutter analyze`로 확인합니다.
> 막히면 `/tutor-hint`.
