"""Make a standalone HTML with the engine, fonts, procedural audio and graphics embedded."""
import base64
import json
import sys
from pathlib import Path
directory=Path(__file__).resolve().parent/'dist'
def raw(path):
    return base64.b64encode((directory/path).read_bytes()).decode()
def asset(path,kind):
    return f'data:{kind};base64,' + raw(path)
s=(directory/'index.html').read_text()
style=(directory/'style.css').read_text().replace('url(north.webp)','url('+asset('north.webp','image/webp')+')').replace('url(cinzel-latin-600-normal.woff)','url('+asset('cinzel-latin-600-normal.woff','font/woff')+')')
s=s.replace('href="crest.svg"','href="'+asset('crest.svg','image/svg+xml')+'"')
s=s.replace('<link rel="stylesheet" href="style.css">','<style>'+style+'</style>')
previews=json.dumps([asset('views/%02d.webp'%i,'image/webp') for i in range(22)])
data='<script>window.northBytes="'+raw('north.wasm')+'";window.northViews='+previews+';</script>'
s=s.replace('</head>',data+'\n<!-- Cinzel font license\n'+(directory/'LICENSE.txt').read_text().replace('--','—')+'-->\n</head>')
for k in ('render.js','sound.js','saga.js','geography.js','climate.js','world.js','atlas.js','music.js','navigation.js','bench.js','flight.js'):
    s=s.replace('<script src="'+k+'"></script>','<script>\n'+(directory/k).read_text()+'\n</script>')
out=Path(sys.argv[1]) if len(sys.argv)>1 else Path('StormKingsFlight.html')
out.write_text(s)
print(out, out.stat().st_size)
