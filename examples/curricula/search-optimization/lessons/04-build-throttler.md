# Lesson 4 · Build a Throttler and Compare

## 목표

`Debouncer`와 짝이 되는 재사용 가능한 `Throttler`를 `shared/`에 만들고,
**언제 throttle이 debounce보다 나은지**를 스스로 설명할 수 있게 됩니다.

## Throttle의 의미

Throttle은 호출이 계속 들어와도 **interval마다 최대 한 번만** 콜백을 실행합니다.
Debounce처럼 "끝날 때까지 미루는" 게 아니라, "진행 중에도 주기적으로 흘려보내는" 것입니다.

같은 입력 `f-l-u-t-t-e-r`(각 50ms 간격)에 대해:
- **Debounce(350ms)**: 타이핑 끝나고 350ms 뒤 → 실행 **1번**.
- **Throttle(200ms)**: 타이핑 중 200ms마다 → 실행 **여러 번**(0ms, 200ms, ...).

## Leading edge vs Trailing edge

Throttle을 만들 때 결정해야 하는 것:

- **Leading edge**: 첫 호출이 오면 **즉시** 실행하고, 그 후 interval 동안 무시.
  → 반응이 빠르게 느껴짐. 버튼 연타 방지 등에 적합.
- **Trailing edge**: interval이 끝나는 시점에 **마지막 값**으로 실행.
  → 마지막 상태를 반영. 스크롤 위치 같은 "최신값" 갱신에 적합.

둘 다 구현할 수도 있지만, 이번엔 **하나를 명확히 선택**하고 그 이유를 남기세요.

## 스케치 (직접 채워보세요)

```dart
// lib/shared/async/throttler.dart
import 'dart:async';

class Throttler {
  Throttler(this.interval);
  final Duration interval;
  Timer? _cooldown;

  void call(void Function() action) {
    // TODO(leading 예시):
    // 쿨다운 중이면 무시. 아니면 action 실행 후 interval 동안 쿨다운 Timer 설정.
  }

  void dispose() {
    // TODO: pending timer 취소
  }
}
```

## 검색 UI에서 throttle이 맞는 자리

검색 "쿼리 → 네트워크"는 debounce가 정답이지만, 검색 화면 안에도 throttle이
어울리는 곳이 있습니다. 예:
- 결과 리스트 **무한 스크롤 중** "현재 보이는 개수/스크롤 위치"를 실시간 표시.
- 타이핑 중 **애널리틱스 핑**을 최대 1초에 한 번만 보내기.
- 실시간 "검색 중..." 진행 인디케이터 갱신.

하나를 골라, 왜 debounce가 아니라 throttle인지 설명하세요.

## 이번 레슨에서 할 일

1. `Throttler`를 완성 (leading/trailing 중 하나를 명확히).
2. 검색 UI에서 throttle이 debounce보다 나은 시나리오 하나를, 근거와 함께 노트로.
3. 같은 빠른 입력에 대해 debounce와 throttle의 실행 패턴이 어떻게 다른지 대비.

## 통과 기준 (checkpoint)

- `Throttler`를 보여주고 interval 게이트(쿨다운)를 설명한다.
- leading/trailing 중 무엇을 구현했는지 말한다.
- throttle을 택할 시나리오 하나와 그 이유를 댄다.
