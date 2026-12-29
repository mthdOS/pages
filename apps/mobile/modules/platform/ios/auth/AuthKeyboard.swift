import Combine
import SwiftUI
import UIKit

/// Where the keyboard's top edge is, in screen coordinates, and how long it takes to get there.
///
/// The auth screens opt out of the system's automatic keyboard avoidance so the layout does not
/// react to the sheet's changing safe area. The footer reads this instead and lifts itself by the
/// part of the keyboard that covers it.
final class AuthKeyboard: ObservableObject {
  /// `greatestFiniteMagnitude` while the keyboard is hidden or floating.
  @Published private(set) var top: CGFloat = .greatestFiniteMagnitude
  private var token: AnyCancellable?

  init() {
    token = NotificationCenter.default
      .publisher(for: UIResponder.keyboardWillChangeFrameNotification)
      .sink { [weak self] note in self?.move(note) }
  }

  private func move(_ note: Notification) {
    guard let end = (note.userInfo?[UIResponder.keyboardFrameEndUserInfoKey] as? NSValue)?.cgRectValue
    else { return }
    let duration = note.userInfo?[UIResponder.keyboardAnimationDurationUserInfoKey] as? Double ?? 0.25
    // A floating keyboard (iPad) covers nothing along the bottom edge.
    let docked = end.width >= UIScreen.main.bounds.width && end.maxY >= UIScreen.main.bounds.height
    withAnimation(.easeInOut(duration: duration)) {
      top = docked ? end.minY : .greatestFiniteMagnitude
    }
  }
}
