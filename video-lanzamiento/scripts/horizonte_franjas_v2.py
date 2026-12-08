# Regenera public/hz para la versión 2 del teaser «Siempre hay más por caminar» (src/Horizonte.tsx; la v1 es scripts/horizonte_franjas.py).
# Antes, bajar a /tmp/src: Pexels 3999620 (pexels.com/download/video/3999620/ -> pexels3999620.mp4) y Mixkit 44358 en 4K
# (assets.mixkit.co/videos/44358/44358-2160.mp4 -> m44358.mp4). Logos de locales: public/hz/locales (del panel y de la web).
# Música: public/audio/horizonte-mezcla.wav = audio del primer video exportado (Rubric + efectos, scripts/horizonte_sonido.py).
# Uso: python3 scripts/horizonte_franjas_v2.py <video v1 exportado.mp4>
# Fotos desde los originales; pies y trail desde los videos 4K; las tomas propias de Tarija (cuyas grabaciones
# originales no están) se recuperan del video ya exportado, en la misma franja y geometría.
import subprocess, os, io, json, sys
sys.path.insert(0, 'scripts')
from PIL import Image, ImageFilter, ImageEnhance, ImageStat
W, H = 1080, 820
os.makedirs('public/hz', exist_ok=True)
LUZ = {}
def cubrir(im, w, h, z=1.0, cx=0.5, cy=0.5):
    s = max(w / im.width, h / im.height) * z
    cw, ch = min(w / s, im.width), min(h / s, im.height)
    x = max(0, min(cx * im.width - cw / 2, im.width - cw)); y = max(0, min(cy * im.height - ch / 2, im.height - ch))
    return im.resize((w, h), Image.LANCZOS, box=(x, y, x + cw, y + ch))
def fondo(nombre, im):
    f = cubrir(im, 270, 480).filter(ImageFilter.GaussianBlur(7)).resize((1080, 1920), Image.BICUBIC)
    f = ImageEnhance.Brightness(f).enhance(0.86)
    f.save(f'public/hz/{nombre}-fondo.jpg', quality=92)
def foto(nombre, src, z=1.0, cx=0.5, cy=0.5):
    im = Image.open(src).convert('RGB')
    # al doble de resolución: la franja se agranda 1,14 en el video, así no pierde nitidez
    cubrir(im, W * 2, H * 2, z, cx, cy).filter(ImageFilter.UnsharpMask(1.2, 35, 2)).save(f'public/hz/{nombre}.jpg', quality=95)
    fondo(nombre, im)
def video(nombre, src, ini=0.0, z=1.0, cx=0.5, cy=0.5):
    W2, H2 = 1404, 1066  # 1,3 x: margen para la escala 1,14 sin reescalar hacia arriba
    vf = (f"scale=w='max({W2}/iw,{H2}/ih)*{z}*iw':h=-2:flags=lanczos,"
          f"crop={W2}:{H2}:'min(max((iw*{cx})-{W2}/2,0),iw-{W2})':'min(max((ih*{cy})-{H2}/2,0),ih-{H2})',unsharp=5:5:0.5:5:5:0,fps=30,format=yuv420p")
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(ini), '-t', '1.2', '-i', src, '-an', '-vf', vf,
                    '-c:v', 'libx264', '-preset', 'slow', '-crf', '12', f'public/hz/{nombre}.mp4'], check=True)
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(ini + 0.4), '-i', src, '-frames:v', '1', '-f', 'image2pipe', '-vcodec', 'png', '-'], capture_output=True).stdout
    fondo(nombre, Image.open(io.BytesIO(raw)).convert('RGB'))
F = 'public/yasi/f/'
foto('vinedos', F + 'vinedos.jpg', 1.0, 0.5, 0.62)
foto('laguna', F + 'laguna-colorada.jpg', 1.0, 0.5, 0.6)
foto('cartel', F + 'cartel-tarija.webp', 1.0, 0.5, 0.6)
foto('chunchos', F + 'chunchos-san-roque.jpg', 1.0, 0.5, 0.55)
foto('mirador', F + 't-mirador-copa.jpg', 1.0, 0.5, 0.6)
foto('san-jacinto', F + 'san-jacinto.jpg', 1.0, 0.5, 0.6)
foto('uyuni', F + 'uyuni-amanecer.jpg', 1.0, 0.5, 0.6)
foto('titicaca', F + 'titicaca-terrazas.jpg', 1.0, 0.5, 0.6)
foto('plaza-lf', F + 't-plaza-luis-de-fuentes.jpg', 1.0, 0.5, 0.6)
foto('lp-noche', F + 'lp-noche.jpg', 1.0, 0.5, 0.55)
video('pies-pov', '/tmp/src/pexels3999620.mp4', 1.7, 1.0, 0.5, 0.55)
video('trail', '/tmp/src/m44358.mp4', 0.2, 1.0, 0.5, 0.6)

# tomas recuperadas del video exportado: [nombre, primer cuadro, último cuadro (excl.)]
ORIG = sys.argv[1]
REC = [('calle-tarija', 76, 95), ('plaza-palmeras', 133, 152), ('sendero-baranda', 171, 190), ('calle-iglesia', 190, 209),
       ('palomas', 228, 247), ('canon', 266, 285), ('parque', 304, 323), ('plaza-arboles', 342, 361), ('catedral', 418, 437),
       ('sendero2', 485, 494)]
for n, a, b in REC:
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', ORIG, '-an', '-vf',
                    f"select='between(n,{a},{b - 1})',setpts=N/30/TB,crop=1080:820:0:1100,hqdn3d=1.2:1.2:3:3,unsharp=5:5:0.55:5:5:0,format=yuv420p",
                    '-r', '30', '-c:v', 'libx264', '-preset', 'slow', '-crf', '10', f'public/hz/{n}-rec.mp4'], check=True)
    # fondo: arriba, el fondo difuminado del propio video (sin la palabra); abajo, la franja difuminada
    m = (a + b) // 2
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', ORIG, '-vf', f"select='eq(n,{m})'", '-frames:v', '1', '-f', 'image2pipe', '-vcodec', 'png', '-'], capture_output=True).stdout
    fr = Image.open(io.BytesIO(raw)).convert('RGB')
    abajo = cubrir(fr.crop((0, 1300, 1080, 1920)), 270, 480).filter(ImageFilter.GaussianBlur(7)).resize((1080, 1920), Image.BICUBIC)
    abajo = ImageEnhance.Brightness(abajo).enhance(0.86)
    arriba = fr.crop((0, 0, 1080, 980)).filter(ImageFilter.GaussianBlur(4))
    out = abajo.copy(); out.paste(arriba, (0, 0))
    # mezcla suave entre las dos en 820-980
    mask = Image.linear_gradient('L').resize((1080, 160))
    out.paste(abajo.crop((0, 820, 1080, 980)), (0, 820), mask)
    out.save(f'public/hz/{n}-fondo.jpg', quality=92)
print('ok')
