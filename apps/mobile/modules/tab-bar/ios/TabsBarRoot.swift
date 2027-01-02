import SwiftUI

/// The `Tabs.Root` layout without its content: the bar at the bottom of the screen and the
/// long-press menu panels above it. Tab content is drawn by NitroUI, not hosted here.
@available(iOS 26.0, *)
struct TabsBarRoot: View {
  let model: TabsModel

  var body: some View {
    let style = model.style
    ZStack {
      GeometryReader { proxy in
        if !model.items.isEmpty {
          TabsBar(
            items: model.items, style: style, menu: model.menu,
            selection: Binding { model.selection } set: { model.select($0) }
          )
          .id([CGFloat(model.items.count), style.spacing, style.tabSize.width, style.tabSize.height])
          // 10pt into the home indicator's area, and at least 8pt above the edge on screens without one.
          .padding(.bottom, Self.bottomPadding(safeAreaBottom: proxy.safeAreaInsets.bottom))
          .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottom)
          .ignoresSafeArea(edges: .bottom)
        }
      }
      TabsMenuPanel(menu: model.menu, rows: model.menus, style: style)
        .ignoresSafeArea()
    }
    .onChange(of: model.selection) {
      if model.menu.shown != model.selection { model.menu.show(nil) }
    }
  }

  static let minimumBottomPadding: CGFloat = 8

  static func bottomPadding(safeAreaBottom: CGFloat) -> CGFloat {
    max(safeAreaBottom - 10, minimumBottomPadding)
  }
}
