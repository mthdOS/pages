import SwiftUI
import UIKit

@available(iOS 26.0, *)
extension EnvironmentValues {
    @Entry var tabsStyle = TabsBar.Style()
}

@available(iOS 26.0, *)
extension View {
    func tabSpacing(_ spacing: CGFloat) -> some View { tabsStyle { $0.customSpacing = spacing } }

    func tabSize(width: CGFloat, height: CGFloat) -> some View { tabsStyle { $0.customTabSize = CGSize(width: width, height: height) } }

    func indicatorColor(_ color: Color) -> some View { tabsStyle { $0.pillColor = UIColor(color) } }

    func iconTint(_ tint: Color, selected: Color) -> some View {
        tabsStyle { $0.tint = UIColor(tint); $0.selectedTint = UIColor(selected) }
    }

    func tabLabels(_ visibility: Visibility) -> some View { tabsStyle { $0.labels = visibility == .visible } }

    func holdDelay(_ delay: Duration) -> some View { tabsStyle { $0.holdDelay = delay } }

    func menuDelay(_ delay: Duration) -> some View { tabsStyle { $0.menuDelay = delay } }

    func stretchReduction(_ amount: CGFloat) -> some View { tabsStyle { $0.stretchReduction = amount } }

    private func tabsStyle(_ change: @escaping (inout TabsBar.Style) -> Void) -> some View {
        transformEnvironment(\.tabsStyle, transform: change)
    }
}

@available(iOS 26.0, *)
@MainActor @Observable
final class TabsMenu {
    private(set) var shown: Int?
    private(set) var held: Namespace.ID?
    private(set) var lean: [Int: CGSize] = [:]
    @ObservationIgnored var frames: [Int: CGRect] = [:]
    @ObservationIgnored var rows: [Namespace.ID: (tab: Int, frame: CGRect, action: () -> Void)] = [:]

    func show(_ tab: Int?) {
        guard shown != tab else { return }
        if let tab {
            if let held, rows[held]?.tab == tab { self.held = nil }
            lean[tab] = nil
        }
        withAnimation(.spring(duration: 0.3, bounce: tab == nil ? 0 : 0.3)) { shown = tab }
    }

    func drag(to point: CGPoint?) {
        guard let shown else { return }
        var row: Namespace.ID?
        var out = CGSize.zero
        if let point {
            let rows = rows.filter { $0.value.tab == shown }
            let frame = frames[shown] ?? .zero
            let top = rows.values.lazy.map(\.frame.minY).min() ?? 0
            let y = point.y - frame.minY
            let inside = CGPoint(x: point.x - frame.minX, y: y < top && y > top - 44 ? top : y)
            row = rows.first { $0.value.frame.contains(inside) }?.key
            let edge = frame.insetBy(dx: 8, dy: 8)
            out = CGSize(width: min(point.x - edge.minX, 0) + max(point.x - edge.maxX, 0),
                         height: min(point.y - edge.minY, 0))
        }
        if held != row { held = row }
        func resisted(_ distance: CGFloat) -> CGFloat { (1 - 1 / (abs(distance) * 0.55 / 12 + 1)) * 12 * (distance < 0 ? -1 : 1) }
        let lean = CGSize(width: resisted(out.width), height: resisted(out.height))
        if lean != self.lean[shown] ?? .zero { withAnimation(.spring(duration: 0.25, bounce: 0.25)) { self.lean[shown] = lean } }
    }

    func drop(choosing: Bool = true) {
        if choosing, let held, let row = rows[held], row.tab == shown { return row.action() }
        drag(to: nil)
    }
}

@available(iOS 26.0, *)
struct TabsMenuPanel: View {
    let menu: TabsMenu
    let rows: [AnyView?]
    let style: TabsBar.Style
    @Namespace private var space
    @Namespace private var stage

    var body: some View {
        GeometryReader { area in
            if let tab = menu.shown {
                let lens = regrabArea(tab, in: area.size).offsetBy(dx: area.frame(in: .global).minX, dy: area.frame(in: .global).minY)
                let holes = [lens, menu.frames[tab] ?? .zero]
                GeometryReader { screen in
                    let origin = screen.frame(in: .global).origin
                    Color.clear
                        .contentShape(Hole(holes: holes.map { $0.offsetBy(dx: -origin.x, dy: -origin.y) }), eoFill: true)
                        .onTapGesture { menu.show(nil) }
                }
                .ignoresSafeArea()
            }
            ForEach(rows.indices, id: \.self) { tab in
                if let rows = rows[tab] { panel(tab, rows, in: area.size, at: area.frame(in: .global).origin) }
            }
        }
        .allowsHitTesting(menu.shown != nil)
        .sensoryFeedback(.impact(weight: .medium), trigger: menu.shown) { _, new in new != nil }
        .sensoryFeedback(.selection, trigger: menu.held) { _, new in new != nil }
    }

    private func regrabArea(_ tab: Int, in area: CGSize) -> CGRect {
        let x = area.width / 2 + (CGFloat(tab) - CGFloat(rows.count - 1) / 2) * style.spacing
        let top = style.tabSize.height / 2 + style.raisedOffset + style.pillSize.height * style.raisedScale / 2
        return CGRect(x: x - style.spacing / 2, y: area.height - top, width: style.spacing, height: top)
    }

    private nonisolated struct Hole: Shape {
        var holes: [CGRect]
        func path(in rect: CGRect) -> Path {
            var path = Path(rect)
            holes.forEach { path.addRect($0) }
            return path
        }
    }

    private func panel(_ tab: Int, _ rows: AnyView, in area: CGSize, at origin: CGPoint) -> some View {
        let open = menu.shown == tab
        let lean = menu.lean[tab] ?? .zero
        let stage = stage
        let x = area.width / 2 + (CGFloat(tab) - CGFloat(self.rows.count - 1) / 2) * style.spacing
        let width = style.pillSize.width * style.raisedScale
        let top = style.tabSize.height / 2 + style.raisedOffset + style.pillSize.height * style.raisedScale / 2
        return VStack(alignment: .leading, spacing: 0) { rows }
            .buttonStyle(TabsMenuRow(menu: menu, tab: tab, space: space))
            .padding(.vertical, 8)
            .frame(width: 250)
            .background(alignment: .topLeading) {
                if let row = menu.held.flatMap({ menu.rows[$0] }), row.tab == tab {
                    Capsule().fill(.primary.opacity(0.14))
                        .frame(width: row.frame.width - 20, height: row.frame.height - 4)
                        .offset(x: row.frame.minX + 10, y: row.frame.minY + 2)
                }
            }
            .animation(.snappy(duration: 0.2), value: menu.held)
            .coordinateSpace(.named(space))
            .glassEffect(.regular, in: .rect(cornerRadius: 28))
            .accessibilityAction(.escape) { menu.show(nil) }
            .scaleEffect(x: 1 + 0.0045 * lean.height + 0.0025 * abs(lean.width), y: 1 - 0.0025 * lean.height)
            .offset(lean)
            .onGeometryChange(for: CGRect.self) { $0.frame(in: .named(stage)).offsetBy(dx: origin.x, dy: origin.y) } action: { menu.frames[tab] = $0 }
            .padding(.leading, min(max(x < area.width / 2 ? x - width / 2 : x + width / 2 - 250, 16), area.width - 266))
            .padding(.bottom, top + 12)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottomLeading)
            .coordinateSpace(.named(stage))
            .scaleEffect(open ? 1 : 0.2, anchor: UnitPoint(x: x / area.width, y: 1 - top / area.height))
            .opacity(open ? 1 : 0)
            .allowsHitTesting(false)
            .accessibilityHidden(!open)
    }
}

@available(iOS 26.0, *)
private struct TabsMenuRow: PrimitiveButtonStyle {
    let menu: TabsMenu
    let tab: Int
    let space: Namespace.ID
    @Namespace private var id

    func makeBody(configuration: Configuration) -> some View {
        let run = {
            menu.show(nil)
            configuration.trigger()
        }
        Button(role: configuration.role, action: run) {
            configuration.label
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(.horizontal, 22)
                .padding(.vertical, 14)
                .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .onGeometryChange(for: CGRect.self) { $0.frame(in: .named(space)) } action: { menu.rows[id] = (tab, $0, run) }
        .onDisappear { menu.rows[id] = nil }
    }
}
