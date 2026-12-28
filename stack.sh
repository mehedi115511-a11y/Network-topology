#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
test "$UID" = 0
for h in "$1" "$2" "$3";do [[ "$h" =~ ^[a-zA-Z0-9.-]+$ ]] || exit 1;done
[[ $1 != "$2" && $1 != "$3" && $2 != "$3" ]]
test ! -e /etc/linkview.env && test ! -e /etc/nginx/sites-enabled/linkview || exit 1
apt-get update
apt-get install -y curl openssl nginx certbot python3-certbot-nginx
systemctl stop nginx
tmp=$(mktemp)
trap 'rm -f "$tmp"' EXIT
curl -fsSL https://uisp.ui.com/install > "$tmp"
bash "$tmp" --unattended --http-port 18080 --https-port 18443
docker compose version || apt-get install -y docker-compose-plugin
mkdir -p /opt/linkview-zabbix
cp compose.yaml /opt/linkview-zabbix/
( cd /opt/linkview-zabbix
  test ! -f .env
  umask 077
  echo DB_PASSWORD=$(openssl rand -hex 24) > .env
  docker compose up -d )
bash install.sh
sed -i "s|^UISP_URL=.*|UISP_URL=https://$2|;s|^ZABBIX_URL=.*|ZABBIX_URL=https://$3|" /etc/linkview.env
systemctl restart linkview
cat > /etc/nginx/sites-enabled/linkview <<NG
map \$http_upgrade \$lv_connection { default upgrade; '' close; }
limit_req_zone \$binary_remote_addr zone=lvlogin:10m rate=5r/m;
NG
for pair in "$1,http://127.0.0.1:8790" "$2,https://127.0.0.1:18443" "$3,http://127.0.0.1:8791";do
  host=${pair%,*}
  upstream=${pair#*,}
  cat >> /etc/nginx/sites-enabled/linkview <<NG
server {
 listen 80;
 server_name $host;
 client_max_body_size 128m;
 proxy_http_version 1.1;
 proxy_set_header Host \$host;
 proxy_set_header X-Forwarded-Proto \$scheme;
 proxy_set_header X-Real-IP \$remote_addr;
 proxy_set_header Upgrade \$http_upgrade;
 proxy_set_header Connection \$lv_connection;
 proxy_read_timeout 3600;
 location / { proxy_pass $upstream; }
 location = /api/login { limit_req zone=lvlogin burst=5 nodelay; proxy_pass $upstream; }
}
NG
done
nginx -t
systemctl start nginx
certbot --nginx --redirect --non-interactive --agree-tos --register-unsafely-without-email -d "$1" -d "$2" -d "$3"
