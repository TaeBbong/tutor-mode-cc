# Lesson 3 · Wire Debounce into a Search Feature

## 목표

앞서 만든 `Debouncer`를 실제 검색 기능에 연결합니다.
이 프로젝트의 기존 컨벤션을 그대로 따릅니다:

```
lib/features/search/
  view/            search_view.dart          (StatefulWidget, getIt로 VM 조회, dispose)
  view_model/      search_view_model.dart     (@injectable, ValueNotifier<검색상태>)
  widgets/         ...                         (결과 리스트 등, 선택)
lib/shared/data/   profile_repository.dart     (search 메서드 추가) 또는 별도 repo
```

참고할 기존 파일:
- `lib/features/infinite_scroll/view/infinite_scroll_view.dart` — `getIt<VM>()` 조회 + `dispose`
- `lib/features/infinite_scroll/view_model/profile_list_view_model.dart` — `@injectable` VM
- `lib/shared/data/profile_repository.dart` — repository + sealed 예외 패턴

## 1) Repository: search 엔드포인트

dummyjson은 검색을 지원합니다:

```
https://dummyjson.com/users/search?q=<query>
```

기존 `ProfileRepository`에 `Future<List<Profile>> searchProfiles(String query)`를
추가하거나 별도 repo로 두세요. 기존 `fetchProfiles`의 에러 처리(sealed
`ProfileRepositoryException`) 스타일을 재사용하면 일관됩니다.

## 2) SearchViewModel

작은 검색 상태를 담는 `ValueNotifier`를 만듭니다. 상태는 최소한:
- 현재 쿼리, 결과 리스트, 로딩 여부, 에러.

`@injectable`을 붙여 기존 VM과 동일하게 DI에 등록합니다.
(build_runner로 `service_locator.config.dart`가 재생성되어야 `getIt`이 찾을 수 있습니다.)

VM은 `search(String query)` 같은 메서드를 노출해 repository를 호출하고 상태를 갱신합니다.
**중요: VM의 search는 debounce를 몰라도 됩니다.** debounce는 입력과 search 호출 "사이"에
끼우는 것이지, search 자체의 책임이 아닙니다. (관심사 분리)

## 3) View: TextField + Debouncer

```dart
// 개념 스케치
final _debouncer = Debouncer(const Duration(milliseconds: 350));
...
TextField(
  onChanged: (query) => _debouncer(() => _viewModel.search(query)),
)
...
@override
void dispose() {
  _debouncer.dispose();   // pending timer 정리
  _viewModel.dispose();
  super.dispose();
}
```

포인트: `onChanged`는 **절대 `_viewModel.search`를 직접 부르지 않습니다.**
반드시 `_debouncer`를 통과시켜, 타이핑이 멈춘 뒤에만 요청이 나가게 합니다.

## 이번 레슨에서 할 일

위 3조각(repository search / injectable VM / debounced TextField)을 이 repo 컨벤션대로
구현하세요. 마지막에 `flutter analyze`가 깨끗해야 합니다.

> SDK/빌드 명령(`dart run build_runner build`, `flutter analyze`)은
> 여러분 터미널에서 실행하는 걸 권장합니다 — 제 셸의 Flutter SDK가 다를 수 있습니다.

## 통과 기준 (checkpoint)

- 빠르게 타이핑하면 멈춘 뒤 **요청이 한 번만** 나가는 걸 보여줄 수 있다.
- `onChanged`가 search를 직접 부르지 않고 debouncer를 거치는 지점을 보여준다.
- `flutter analyze`에 에러가 없다.
