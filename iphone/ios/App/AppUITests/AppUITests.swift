import StoreKitTest
import XCTest

/// Startet die echte App im Simulator und prüft, dass Startseite und Pro-Seite mit den Preisen aus dem App Store erscheinen.
/// Die Produkte kommen dabei aus Dartsman.storekit, es fließt kein Geld.
final class AppUITests: XCTestCase {
    @MainActor
    func testStartUndPro() throws {
        continueAfterFailure = false
        let store = try SKTestSession(configurationFileNamed: "Dartsman")
        store.resetToDefaultState()
        store.disableDialogs = true

        let app = XCUIApplication()
        app.launchArguments = ["-AppleLanguages", "(de)", "-AppleLocale", "de_DE"]
        app.launch()
        let web = app.webViews.firstMatch
        // GitHubs Mac-Server sind beim ersten Start sehr langsam
        let loaded = web.waitForExistence(timeout: 240)
        if !loaded { shot("ohne-webansicht"); print(app.debugDescription) }
        XCTAssertTrue(loaded, "Die Webansicht ist nicht erschienen, App-Zustand \(app.state.rawValue)")

        // Beim ersten Start läuft das Tutorial
        let skip = button("Überspringen", in: web)
        _ = skip.waitForExistence(timeout: 60)
        // Auf langsamen Servern geht der erste Tipp manchmal verloren, deshalb wiederholen, bis das Tutorial weg ist
        let end = Date().addingTimeInterval(120)
        while Date() < end, skip.exists {
            if skip.isHittable { skip.tap() }
            Thread.sleep(forTimeInterval: 2)
        }
        XCTAssertFalse(skip.exists, "Das Tutorial lässt sich nicht überspringen")
        // Der Knopf liegt weiter unten auf der Seite, tap() scrollt selbst dorthin
        let settings = button("Einstellungen", in: web)
        let home = settings.waitForExistence(timeout: 60)
        shot("start")
        if !home { print(app.debugDescription) }
        XCTAssertTrue(home, "Der Knopf für die Einstellungen fehlt")
        settings.tap()
        let pro = button("Dartsman Pro", in: web)
        XCTAssertTrue(pro.waitForExistence(timeout: 60), "Der Knopf für Pro fehlt")
        pro.tap()

        // Die Preiskarten sind Auswahlfelder und keine Knöpfe, deshalb jede Art von Element zulassen.
        // Ohne Antwort vom App Store steht nirgends ein Betrag, nur ein Strich.
        let price = web.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", "19,99")).firstMatch
        let found = price.waitForExistence(timeout: 60)
        shot("pro")
        XCTAssertTrue(found, "Der Jahrespreis aus dem App Store fehlt")
    }

    /// Knöpfe enthalten oft noch ein Symbol oder einen Pfeil, deshalb reicht ein Teil der Beschriftung.
    private func button(_ text: String, in web: XCUIElement) -> XCUIElement {
        web.buttons.matching(NSPredicate(format: "label CONTAINS %@", text)).firstMatch
    }

    private func shot(_ name: String) {
        let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        a.name = name
        a.lifetime = .keepAlways
        add(a)
    }
}
