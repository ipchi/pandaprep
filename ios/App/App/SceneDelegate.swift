import UIKit
import WebKit

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    private let privacyCover = UIView()
    private var observers: [NSObjectProtocol] = []
    private var inactive = true

    private func updatePrivacy() {
        guard let window = window else { return }
        var captured = window.screen.isCaptured
        if #available(iOS 17.0, *) { captured = captured || window.traitCollection.sceneCaptureState == .active }
        privacyCover.isHidden = !inactive && !captured
        window.bringSubviewToFront(privacyCover)
    }

    func sceneWillResignActive(_ scene: UIScene) { inactive = true; updatePrivacy() }
    func sceneDidEnterBackground(_ scene: UIScene) { inactive = true; updatePrivacy() }
    func sceneDidBecomeActive(_ scene: UIScene) { inactive = false; updatePrivacy() }
    func sceneDidDisconnect(_ scene: UIScene) {
        observers.forEach { NotificationCenter.default.removeObserver($0) }
        observers.removeAll()
    }


    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        let webView = WKWebView(frame: .zero, configuration: WKWebViewConfiguration())
        webView.allowsBackForwardNavigationGestures = true
        let controller = UIViewController()
        controller.view = webView

        window = UIWindow(windowScene: windowScene)
        window?.rootViewController = controller
        window?.makeKeyAndVisible()
        privacyCover.frame = window?.bounds ?? .zero
        privacyCover.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        privacyCover.backgroundColor = UIColor(red: 0.97, green: 0.98, blue: 1, alpha: 1)
        let message = UILabel()
        message.text = "PandaPrep · Protected content"
        message.textAlignment = .center
        message.textColor = .systemBlue
        message.frame = privacyCover.bounds
        message.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        privacyCover.addSubview(message)
        window?.addSubview(privacyCover)
        observers.append(NotificationCenter.default.addObserver(forName: UIScreen.capturedDidChangeNotification, object: nil, queue: .main) { [weak self] _ in self?.updatePrivacy() })
        observers.append(NotificationCenter.default.addObserver(forName: UIApplication.userDidTakeScreenshotNotification, object: nil, queue: .main) { [weak webView] _ in
            // Notification arrives after capture and cannot cancel a screenshot.
            webView?.evaluateJavaScript("window.dispatchEvent(new Event('pandaprep-screenshot-taken'))", completionHandler: nil)
        })
        if #available(iOS 17.0, *) {
            window?.registerForTraitChanges([UITraitSceneCaptureState.self]) { [weak self] (_: UIWindow, _: UITraitCollection) in self?.updatePrivacy() }
        }
        updatePrivacy()

        if let hosted = Bundle.main.object(forInfoDictionaryKey: "PandaPrepServerURL") as? String,
           let url = URL(string: hosted), url.scheme == "https", url.host != nil {
            webView.load(URLRequest(url: url))
        } else if let url = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "public") {
            webView.loadFileURL(url, allowingReadAccessTo: url.deletingLastPathComponent())
        }
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        _ = URLContexts
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        _ = userActivity
    }
}
