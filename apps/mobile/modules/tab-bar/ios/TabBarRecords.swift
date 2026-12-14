import SwiftUI
import UIKit

/// Unpacks a colour that arrives from JavaScript as a packed `0xRRGGBBAA` number.
func pagesColor(_ value: Double) -> UIColor? {
  guard let packed = UInt32(exactly: value) else { return nil }
  return UIColor(
    red: CGFloat((packed >> 24) & 255) / 255,
    green: CGFloat((packed >> 16) & 255) / 255,
    blue: CGFloat((packed >> 8) & 255) / 255,
    alpha: CGFloat(packed & 255) / 255
  )
}

extension IconRecord {
  /// The vector glyph, with `rotation` as clockwise degrees.
  var icon: TabBarIcon {
    TabBarIcon(
      viewBox: viewBox,
      rotation: rotation ?? 0,
      paths: paths.map { (d: $0.d, evenOdd: $0.fillRule == "evenodd", strokeWidth: $0.strokeWidth.map { CGFloat($0) }) }
    )
  }
}

extension TabItemRecord {
  /// Content that identifies this tab's title and glyphs, so an unchanged tab is recognised
  /// without rasterizing its icons again.
  var signature: String {
    func describe(_ icon: IconRecord) -> String {
      let paths = icon.paths.map { "\($0.d)/\($0.fillRule ?? "")/\($0.strokeWidth ?? -1)" }
      return "\(icon.viewBox)/\(icon.rotation ?? 0)/" + paths.joined(separator: ";")
    }
    return [key, label, describe(icon), describe(selectedIcon)].joined(separator: "|")
  }

  /// The tab as the `Tabs` bar draws it: the resting glyph outlined, the selected glyph filled.
  func barItem(iconSize: CGFloat) -> TabsBar.Item {
    TabsBar.Item(
      title: label,
      image: icon.icon.templateImage(size: iconSize),
      selectedImage: selectedIcon.icon.templateImage(size: iconSize)
    )
  }
}
