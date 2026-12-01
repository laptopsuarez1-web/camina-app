// Arma y firma un archivo .pkpass (zip con pass.json, imágenes, manifest.json y firma PKCS#7 separada).
import forge from 'npm:node-forge@1.3.1';
import { zipSync } from 'npm:fflate@0.8.2';

const enc = new TextEncoder();

function sha1Hex(bytes: Uint8Array) {
  const md = forge.md.sha1.create();
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  md.update(bin);
  return md.digest().toHex();
}

function binToBytes(bin: string) {
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function signManifest(manifest: string, certPem: string, keyPem: string, wwdrPem: string) {
  const p7 = forge.pkcs7.createSignedData();
  p7.content = forge.util.createBuffer(manifest, 'utf8');
  p7.addCertificate(forge.pki.certificateFromPem(certPem));
  p7.addCertificate(forge.pki.certificateFromPem(wwdrPem));
  p7.addSigner({
    key: forge.pki.privateKeyFromPem(keyPem),
    certificate: forge.pki.certificateFromPem(certPem),
    digestAlgorithm: forge.pki.oids.sha256,
    authenticatedAttributes: [
      { type: forge.pki.oids.contentType, value: forge.pki.oids.data },
      { type: forge.pki.oids.messageDigest },
      { type: forge.pki.oids.signingTime, value: new Date() },
    ],
  });
  p7.sign({ detached: true });
  return binToBytes(forge.asn1.toDer(p7.toAsn1()).getBytes());
}

export function buildPkpass(opts: {
  passJson: unknown;
  files: Record<string, Uint8Array>;
  certPem: string;
  keyPem: string;
  wwdrPem: string;
}) {
  const all: Record<string, Uint8Array> = { ...opts.files, 'pass.json': enc.encode(JSON.stringify(opts.passJson)) };
  const manifestObj: Record<string, string> = {};
  for (const [name, bytes] of Object.entries(all)) manifestObj[name] = sha1Hex(bytes);
  const manifest = JSON.stringify(manifestObj);
  const signature = signManifest(manifest, opts.certPem, opts.keyPem, opts.wwdrPem);
  return zipSync({ ...all, 'manifest.json': enc.encode(manifest), signature }, { level: 6 });
}
