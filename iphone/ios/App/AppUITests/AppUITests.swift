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
        XCTAssertTrue(web.waitForExistence(timeout: 60))

        // Beim ersten Start läuft das Tutorial
        let skip = web.buttons["Überspringen"]
        if skip.waitForExistence(timeout: 20) { skip.tap() }
        let settings = web.buttons["Einstellungen"].firstMatch
        XCTAssertTrue(settings.waitForExistence(timeout: 20))
        shot("start")
        settings.tap()
        let pro = web.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Dartsman Pro'")).firstMatch
        XCTAssertTrue(pro.waitForExistence(timeout: 10))
        pro.tap()

        let price = web.buttons.matching(NSPredicate(format: "label CONTAINS '19,99'")).firstMatch
        let found = price.waitForExistence(timeout: 30)
        shot("pro")
        XCTAssertTrue(found, "Der Jahrespreis aus dem App Store fehlt")
    }

    private func shot(_ name: String) {
        let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        a.name = name
        a.lifetime = .keepAlways
        add(a)
    }
}
