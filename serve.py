#!/usr/bin/env python3
"""Servidor local mínimo para Minimal Minesweeper (las PWA necesitan http://localhost o https).
Uso:  python3 serve.py [puerto] [--no-browser]
"""
import http.server, socketserver, webbrowser, os, sys

PORT = next((int(a) for a in sys.argv[1:] if a.isdigit()), 8765)
os.chdir(os.path.dirname(os.path.abspath(__file__)))

class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      '.webmanifest': 'application/manifest+json', '.js': 'text/javascript'}
    def end_headers(self):
        if self.path.split('?')[0].endswith(('sw.js', '.html', '/')):
            self.send_header('Cache-Control', 'no-cache')
        super().end_headers()
    def log_message(self, *args):
        pass

socketserver.ThreadingTCPServer.allow_reuse_address = True
with socketserver.ThreadingTCPServer(('127.0.0.1', PORT), Handler) as srv:
    url = f'http://localhost:{PORT}/'
    print(f'Minimal Minesweeper en {url}  (Ctrl+C para parar)')
    if '--no-browser' not in sys.argv:
        webbrowser.open(url)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print('\nServidor detenido.')
