// Bare NitroUI invokes native view setters synchronously on the main thread, so the
// @MainActor model is set without an asynchronous dispatch hop.
// Source pattern: https://nitro-ui.com/docs/native-modules and NitroUINavigation/HybridNavigationTabs.swift.
import Foundation
import NitroModules
import NitroUIRenderer
import SwiftUI
import UIKit

final class HybridPagesTabBar: HybridPagesTabBarSpec {
  /// Height reserved for the bar: the tabs plus the least gap kept below them.
  static var containerHeight: Double {
    Double(TabsBar.Style().tabSize.height + TabsBarRoot.minimumBottomPadding)
  }
  static var edgeInset: Double { Double(TabsBarRoot.minimumBottomPadding) }

  /// Side of the square each glyph is drawn in.
  private static let iconSize: CGFloat = 24

  typealias AllowedChildrenType = Never
  let view = TabBarView(frame: .zero)
  let layoutNode = LayoutNode()
  var parentReference: (any HybridViewSpec)?
  var gestureRecognizers: [any HybridGestureRecognizerSpec] = []

  private var tabSignatures: [String] = []
  private var _tabs: [TabItemRecord] = []
  var tabs: [TabItemRecord] {
    get { _tabs }
    set {
      _tabs = newValue
      // Props are resent with every React render; rasterize the glyphs only for tabs that changed.
      let signatures = newValue.map(\.signature)
      guard signatures != tabSignatures else { return }
      tabSignatures = signatures
      MainActor.assumeIsolated {
        view.model.items = newValue.map { $0.barItem(iconSize: Self.iconSize) }
        view.model.menus = newValue.map { _ in nil }
        view.model.selection = Self.clamp(_selectedIndex, count: newValue.count)
      }
    }
  }

  private var _selectedIndex: Double = 0
  var selectedIndex: Double {
    get { _selectedIndex }
    set {
      _selectedIndex = newValue
      MainActor.assumeIsolated { view.model.selection = Self.clamp(newValue, count: view.model.items.count) }
    }
  }

  private var _activeTintColor: Double?
  var activeTintColor: Double? {
    get { _activeTintColor }
    set {
      _activeTintColor = newValue
      MainActor.assumeIsolated {
        view.model.style.selectedTint = newValue.flatMap(pagesColor) ?? TabsBar.Style().selectedTint
      }
    }
  }

  var onTabPress: (any Callback<TabPressEvent, Void>)?

  override init() throws {
    try super.init()
    MainActor.assumeIsolated {
      view.model.onTabPress = { [weak self] index in
        do { try self?.onTabPress?.callSync(TabPressEvent(index: Double(index))) } catch { UIErrorHandler.report(error) }
      }
    }
  }

  private static func clamp(_ index: Double, count: Int) -> Int {
    guard index.isFinite else { return 0 }
    return min(max(Int(index), 0), max(count - 1, 0))
  }
}
