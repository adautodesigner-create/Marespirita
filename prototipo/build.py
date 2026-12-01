#!/usr/bin/env python3
"""Monta o protótipo a partir do site atual.

Os blocos de dados dos livros (z-core, z-le, z-lm, z-ese, z-ci, z-ge) são
copiados byte a byte do index.html oficial — o texto das obras não muda.

Uso:
  python3 prototipo/build.py                 -> prototipo/index.html (+ painel.html)
  python3 prototipo/build.py --out DIR --asset ''  -> versão com covers/ ao lado
"""
import argparse, hashlib, os, re, shutil

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
SRC = os.path.join(AQUI, "src")
# Servidor de estatísticas (Supabase). A chave é a pública: só permite gravar eventos.
SERVIDOR = {"url": "https://kcnpckeesbimweztlrgc.supabase.co", "chave": "sb_publishable_3rSWXm564FKdKc57jaQ1Dw_QeJK_0lM"}


def ler(nome):
    with open(os.path.join(SRC, nome), encoding="utf-8") as f:
        return f.read()


def blocos_de_dados():
    raw = open(os.path.join(RAIZ, "index.html"), "rb").read()
    ini = raw.index(b'<script type="text/plain" id="z-core"')
    fim = raw.index(b"<script>", ini)  # script principal vem logo depois do último bloco
    dados = raw[ini:fim]
    ids = re.findall(rb'id="(z-[a-z]+)"', dados)
    assert ids == [b"z-core", b"z-le", b"z-lm", b"z-ese", b"z-ci", b"z-ge"], ids
    return dados


def montar(out_dir, asset, proto=True, versao="protótipo de 01/12/2026"):
    os.makedirs(out_dir, exist_ok=True)
    css = ler("app.css").replace("__ASSET__", asset)
    tel = ler("telemetria.js")
    app = ler("app.js")
    for parte, txt in (("css", css), ("telemetria", tel), ("app", app)):
        assert "</script" not in txt and "</style" not in txt, parte
    head = (
        ler("head.html")
        .replace("__ASSET__", asset)
        .replace("__MANIFEST__", "" if proto else '<link rel="manifest" href="manifest.webmanifest">')
        .replace("__TELEMETRIA__", tel)
        .replace(
            "__TELCFG__",
            '{endpoint:"%s",chave:"%s",tabela:"eventos"}' % ((SERVIDOR["url"], SERVIDOR["chave"]) if not proto else ("", "")),
        )
        .replace("__CSS__", css)
    )
    flag = (
        '<div class="proto-flag" role="note"><span>PROTÓTIPO</span>'
        '<button type="button" data-demo="on">Ver com leitor de exemplo</button>'
        '<button type="button" onclick="location.href=\'painel.html\'">Painel de uso</button></div>'
        if proto
        else ""
    )
    body = ler("body.html").replace("__PROTO__", flag).replace("__VERSAO__", versao)
    dados = blocos_de_dados()
    html = (
        head.encode()
        + body.encode()
        + dados
        + b"<script>window.LE_PROTO=" + (b"true" if proto else b"false") + b";</script>"
        + b"<script>" + app.encode() + b"</script> </body> </html>"
    )
    with open(os.path.join(out_dir, "index.html"), "wb") as f:
        f.write(html)
    painel = ler("painel.html").replace("__ASSET__", asset).replace(
        "__SRV__", "null" if proto else '{url:"%s",chave:"%s"}' % (SERVIDOR["url"], SERVIDOR["chave"])
    )
    with open(os.path.join(out_dir, "painel.html"), "w", encoding="utf-8") as f:
        f.write(painel)
    return hashlib.sha256(dados).hexdigest(), len(html)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=AQUI)
    ap.add_argument("--asset", default="../")
    ap.add_argument("--copiar-assets", action="store_true")
    ap.add_argument("--oficial", action="store_true", help="gera o site de produção na raiz do repositório")
    a = ap.parse_args()
    if a.oficial:
        h, n = montar(RAIZ, "", proto=False, versao="de 01/12/2026")
        print(f"oficial  {n/1e6:.2f} MB  dados sha256={h[:16]}")
        raise SystemExit
    h, n = montar(a.out, a.asset)
    if a.copiar_assets:
        for pasta in ("covers", "icons"):
            shutil.copytree(os.path.join(RAIZ, pasta), os.path.join(a.out, pasta), dirs_exist_ok=True)
    print(f"ok  {n/1e6:.2f} MB  dados sha256={h[:16]}")
