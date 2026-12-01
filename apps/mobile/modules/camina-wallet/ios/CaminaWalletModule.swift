import ExpoModulesCore
import PassKit
import UIKit

// Tarjeta de Camina en Apple Wallet, sin salir de la app:
//  - addPassFromUrl: baja el .pkpass y muestra la hoja nativa de Apple ("Agregar"), igual que Starbucks o una aerolínea.
//  - hasPass / openPass: saber si la tarjeta ya está en la Wallet y abrirla ahí.
//  - CaminaWalletButton: el botón oficial "Agregar a Apple Wallet" (PKAddPassButton), en el idioma del teléfono.
public final class CaminaWalletModule: Module {
  private var session: AddPassSession?

  public func definition() -> ModuleDefinition {
    Name("CaminaWallet")

    Function("canAddPasses") { () -> Bool in
      return PKPassLibrary.isPassLibraryAvailable() && PKAddPassesViewController.canAddPasses()
    }

    Function("hasPass") { (passTypeIdentifier: String, serialNumber: String) -> Bool in
      guard PKPassLibrary.isPassLibraryAvailable() else { return false }
      return PKPassLibrary().pass(withPassTypeIdentifier: passTypeIdentifier, serialNumber: serialNumber) != nil
    }

    AsyncFunction("openPass") { (passTypeIdentifier: String, serialNumber: String, promise: Promise) in
      guard PKPassLibrary.isPassLibraryAvailable(),
            let pass = PKPassLibrary().pass(withPassTypeIdentifier: passTypeIdentifier, serialNumber: serialNumber),
            let url = pass.passURL else {
        promise.resolve(false)
        return
      }
      UIApplication.shared.open(url, options: [:]) { opened in
        promise.resolve(opened)
      }
    }
    .runOnQueue(.main)

    AsyncFunction("addPassFromUrl") { (urlString: String, promise: Promise) in
      guard let url = URL(string: urlString) else {
        promise.reject("ERR_WALLET_URL", "Enlace del pase no válido")
        return
      }
      var request = URLRequest(url: url)
      request.cachePolicy = .reloadIgnoringLocalCacheData
      request.timeoutInterval = 30
      URLSession.shared.dataTask(with: request) { [weak self] data, response, error in
        let status = (response as? HTTPURLResponse)?.statusCode ?? 0
        guard error == nil, status == 200, let data = data, !data.isEmpty else {
          promise.reject("ERR_WALLET_DOWNLOAD", "No se pudo bajar el pase (\(status))")
          return
        }
        DispatchQueue.main.async {
          guard let self = self else {
            promise.reject("ERR_WALLET_PRESENT", "La app se cerró")
            return
          }
          self.showAddSheet(data: data, promise: promise)
        }
      }.resume()
    }

    View(CaminaWalletButton.self) {
      Events("onPress")

      Prop("outline") { (view, outline: Bool?) in
        view.outline = outline ?? false
      }

      OnViewDidUpdateProps { view in
        view.mountIfNeeded()
      }
    }
  }

  private func showAddSheet(data: Data, promise: Promise) {
    let pass: PKPass
    do {
      pass = try PKPass(data: data)
    } catch {
      promise.reject("ERR_WALLET_PASS", "El pase no es válido: \(error.localizedDescription)")
      return
    }
    guard let controller = PKAddPassesViewController(pass: pass),
          let presenter = appContext?.utilities?.currentViewController() else {
      promise.reject("ERR_WALLET_PRESENT", "No se pudo mostrar la hoja de Wallet")
      return
    }
    let current = AddPassSession(pass: pass) { [weak self] added in
      self?.session = nil
      promise.resolve(added ? "added" : "cancelled")
    }
    session = current
    controller.delegate = current
    presenter.present(controller, animated: true)
  }
}

// Espera a que la persona toque "Agregar" o "Cancelar" en la hoja de Apple y avisa si la tarjeta quedó en la Wallet.
final class AddPassSession: NSObject, PKAddPassesViewControllerDelegate {
  private let pass: PKPass
  private let done: (Bool) -> Void

  init(pass: PKPass, done: @escaping (Bool) -> Void) {
    self.pass = pass
    self.done = done
  }

  func addPassesViewControllerDidFinish(_ controller: PKAddPassesViewController) {
    let pass = self.pass
    let done = self.done
    controller.dismiss(animated: true) {
      done(PKPassLibrary().containsPass(pass))
    }
  }
}

// Botón oficial de Apple. Lo dibuja el sistema: texto, ícono de Wallet e idioma correctos (lo que pide Apple en la revisión).
public final class CaminaWalletButton: ExpoView {
  let onPress = EventDispatcher()
  private var button: PKAddPassButton?

  var outline = false {
    didSet {
      button?.addPassButtonStyle = outline ? .blackOutline : .black
    }
  }

  func mountIfNeeded() {
    guard button == nil else { return }
    let child = PKAddPassButton(addPassButtonStyle: outline ? .blackOutline : .black)
    child.translatesAutoresizingMaskIntoConstraints = false
    child.addTarget(self, action: #selector(handlePress), for: .touchUpInside)
    addSubview(child)
    NSLayoutConstraint.activate([
      child.topAnchor.constraint(equalTo: topAnchor),
      child.bottomAnchor.constraint(equalTo: bottomAnchor),
      child.leadingAnchor.constraint(equalTo: leadingAnchor),
      child.trailingAnchor.constraint(equalTo: trailingAnchor),
    ])
    button = child
  }

  @objc
  private func handlePress() {
    onPress()
  }
}
