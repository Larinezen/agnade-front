import urllib.request, ssl

urls = [
    'http://localhost:8080',
    'https://localhost:7016/api/Cep/01001000',
    'https://localhost:7016/swagger/v1/swagger.json'
]
ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

for url in urls:
    try:
        if url.startswith('https'):
            r = urllib.request.urlopen(url, context=ctx, timeout=5)
        else:
            r = urllib.request.urlopen(url, timeout=5)
        print(url, 'OK', r.status)
        print(r.read(200).decode('utf-8', errors='ignore'))
    except Exception as e:
        print(url, 'ERROR', type(e).__name__, e)
