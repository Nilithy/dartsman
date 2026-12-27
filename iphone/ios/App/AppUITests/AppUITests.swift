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
        let skip = web.buttons["Überspringen"]
        if skip.waitForExistence(timeout: 60) { skip.tap() }
        let settings = web.buttons["Einstellungen"].firstMatch
        XCTAssertTrue(settings.waitForExistence(timeout: 60))
        shot("start")
        settings.tap()
        let pro = web.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Dartsman Pro'")).firstMatch
        XCTAssertTrue(pro.waitForExistence(timeout: 60))
        pro.tap()

        let price = web.buttons.matching(NSPredicate(format: "label CONTAINS '19,99'")).firstMatch
        let found = price.waitForExistence(timeout: 60)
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
