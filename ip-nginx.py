import ipaddress,sys
ip=str(ipaddress.IPv4Address(sys.argv[1]))
print('''map $http_upgrade $lv_connection { default upgrade; '' close; }
limit_req_zone $binary_remote_addr zone=lvlogin:10m rate=5r/m;
server {
 listen 80 default_server;
 server_name _;
 location ^~ /.well-known/acme-challenge/ { root /var/www/linkview-acme; }
 location / { return 404; }
}''')
if len(sys.argv)>2:sys.exit()
for port,up in [(8443,'http://127.0.0.1:8790'),(9443,'https://127.0.0.1:18443'),(10443,'http://127.0.0.1:8791')]:
 print(f'''
server {{
 listen {port} ssl;
 server_name {ip};
 ssl_certificate /etc/letsencrypt/live/linkview-ip/fullchain.pem;
 ssl_certificate_key /etc/letsencrypt/live/linkview-ip/privkey.pem;
 ssl_protocols TLSv1.2 TLSv1.3;
 client_max_body_size 128m;
 proxy_http_version 1.1;
 proxy_set_header Host {ip}:{port};
 proxy_set_header X-Forwarded-Host {ip}:{port};
 proxy_set_header X-Forwarded-Port {port};
 proxy_set_header X-Forwarded-Proto https;
 proxy_set_header X-Real-IP $remote_addr;
 proxy_set_header X-Forwarded-For $remote_addr;
 proxy_set_header Upgrade $http_upgrade;
 proxy_set_header Connection $lv_connection;
 proxy_read_timeout 3600;
 location / {{ proxy_pass {up}; }}''')
 if port==8443:print(' location = /api/login { limit_req zone=lvlogin burst=5 nodelay; proxy_pass http://127.0.0.1:8790; }')
 print('}')
