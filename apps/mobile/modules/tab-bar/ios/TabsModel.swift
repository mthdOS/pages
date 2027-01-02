import SwiftUI
import UIKit

/// What the `Tabs` bar shows, set by the Nitro view and read by `TabsBarRoot`.
///
/// Selection is owned by React Navigation. `select` is what a touch on the bar reports;
/// `selectedIndex` from JavaScript lands in `selection` without reporting back.
@available(iOS 26.0, *)
@MainActor @Observable
final class TabsModel {
  var items: [TabsBar.Item] = []
  var selection = 0
  var style = TabsBar.Style()
  /// The long-press menu panels, one entry per tab; nil for a tab without a menu.
  var menus: [AnyView?] = []
  @ObservationIgnored let menu = TabsMenu()
  @ObservationIgnored var onTabPress: (Int) -> Void = { _ in }

  /// Reports a tab chosen on the bar, once per change.
  func select(_ index: Int) {
    guard items.indices.contains(index), index != selection else { return }
    selection = index
    onTabPress(index)
  }
}
