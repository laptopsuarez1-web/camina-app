Pod::Spec.new do |s|
  s.name           = 'CaminaWallet'
  s.version        = '1.0.0'
  s.summary        = 'Tarjeta de Camina en Apple Wallet (hoja nativa "Agregar a Wallet")'
  s.description    = 'Baja el pase de Camina y muestra la hoja de Apple para agregarlo, sin salir de la app.'
  s.license        = 'MIT'
  s.author         = 'Camina'
  s.homepage       = 'https://caminaapp.com'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.frameworks = 'PassKit'

  s.source_files = "**/*.{h,m,swift}"
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
