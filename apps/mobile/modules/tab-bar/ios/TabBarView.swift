import SwiftUI
import UIKit

/// Hosts the `Tabs` bar inside NitroUI. The view spans the screen the layout gives it, draws the
/// bar at the bottom, and lets every touch that misses the bar (or an open menu) reach the content
/// underneath.
@available(iOS 26.0, *)
final class TabBarView: UIView {
  let model = TabsModel()
  private let hostingController: UIHostingController<TabsBarRoot>

  override init(frame: CGRect) {
    hostingController = UIHostingController(rootView: TabsBarRoot(model: model))
    super.init(frame: frame)
    backgroundColor = .clear
    hostingController.view.backgroundColor = .clear
    // The bar clears the home indicator itself; the keyboard does not move it, as the system tab
    // bar stays put under the keyboard.
    hostingController.safeAreaRegions = .container
    // NitroUI sizes the host, so SwiftUI never needs to report an intrinsic size back.
    hostingController.sizingOptions = []
    addSubview(hostingController.view)
  }

  @available(*, unavailable)
  required init?(coder: NSCoder) { fatalError("init(coder:) is unavailable") }

  override func layoutSubviews() {
    super.layoutSubviews()
    hostingController.view.frame = bounds
  }

  override func didMoveToWindow() {
    super.didMoveToWindow()
    if window != nil {
      guard hostingController.parent == nil, let parent = nearestViewController() else { return }
      // Navigation and tab controllers expect only screens as children.
      guard !(parent is UINavigationController), !(parent is UITabBarController) else { return }
      parent.addChild(hostingController)
      hostingController.didMove(toParent: parent)
    } else if hostingController.parent != nil {
      hostingController.willMove(toParent: nil)
      hostingController.removeFromParent()
    }
  }

  /// While a menu is open the whole screen is the menu's dismiss area; otherwise only the bar takes touches.
  override func hitTest(_ point: CGPoint, with event: UIEvent?) -> UIView? {
    let view = super.hitTest(point, with: event)
    if model.menu.shown != nil { return view }
    return view === self || view === hostingController.view ? nil : view
  }

  private func nearestViewController() -> UIViewController? {
    var responder = next
    while let current = responder {
      if let controller = current as? UIViewController { return controller }
      responder = current.next
    }
    return nil
  }
}
