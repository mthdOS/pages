// Localized existing TabBarHostingView child-controller integration, with full safe areas for forms.
import SwiftUI
import UIKit

final class AuthHostingView: UIView {
  let model = AuthNativeModel()
  private let controller: UIHostingController<AuthNativeContent>
  override init(frame: CGRect) {
    controller = UIHostingController(rootView: AuthNativeContent(model: model))
    super.init(frame: frame)
    backgroundColor = .clear
    controller.view.backgroundColor = .clear
    controller.sizingOptions = []
    // SwiftUI applies no safe area of its own: its copy reaches a presented sheet half a second after
    // the first layout, which moved the footer by the home indicator's height. The insets come from
    // this view (`syncInsets`) and the keyboard from `AuthKeyboard`, both known at the first layout.
    controller.safeAreaRegions = []
    addSubview(controller.view)
  }
  @available(*, unavailable) required init?(coder: NSCoder) {
    fatalError("init(coder:) has not been implemented")
  }
  private func syncInsets() {
    if model.safeInsets != safeAreaInsets { model.safeInsets = safeAreaInsets }
  }
  override func safeAreaInsetsDidChange() {
    super.safeAreaInsetsDidChange()
    syncInsets()
  }
  override func layoutSubviews() {
    super.layoutSubviews()
    syncInsets()
    controller.view.frame = bounds
  }
  override func didMoveToWindow() {
    super.didMoveToWindow()
    syncInsets()
    if window != nil, controller.parent == nil {
      var responder = next
      while let current = responder {
        if let parent = current as? UIViewController, !(parent is UINavigationController),
          !(parent is UITabBarController)
        {
          parent.addChild(controller)
          controller.didMove(toParent: parent)
          break
        }
        responder = current.next
      }
    } else if window == nil, controller.parent != nil {
      controller.willMove(toParent: nil)
      controller.removeFromParent()
    }
  }
}
