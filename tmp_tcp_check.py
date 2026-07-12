import socket, ssl

for proto in ['plain', 'tls']:
    print('---', proto.upper(), '---')
    try:
        with socket.create_connection(('localhost', 7016), timeout=5) as sock:
            sock.settimeout(5)
            if proto == 'tls':
                ctx = ssl.create_default_context()
                ctx.check_hostname = False
                ctx.verify_mode = ssl.CERT_NONE
                with ctx.wrap_socket(sock, server_hostname='localhost') as ssock:
                    print('TLS handshake succeeded')
                    ssock.sendall(b'GET /api/Cep/01001000 HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n\r\n')
                    print(ssock.recv(300).decode('utf-8', errors='ignore'))
            else:
                sock.sendall(b'GET /api/Cep/01001000 HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n\r\n')
                data = sock.recv(300)
                print(data.decode('utf-8', errors='ignore'))
    except Exception as e:
        print('ERROR', type(e).__name__, e)
