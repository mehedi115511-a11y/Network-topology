#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
ip=${1:?Usage: sudo bash stack-ip.sh PUBLIC_IPV4}
python3 - "$ip" <<'PY'
import sys,ipaddress
a=ipaddress.IPv4Address(sys.argv[1])
if not a.is_global or a.is_multicast:sys.exit('Use a public IPv4 assigned to this server')
PY
test "$UID" = 0
. /etc/os-release
[[ "$ID" == ubuntu && "$VERSION_ID" == 24.04 && "$(uname -m)" == x86_64 ]] || { echo 'Requires fresh Ubuntu 24.04 x86_64'; exit 1; }
for f in /etc/linkview.env /etc/nginx /home/unms /opt/linkview-zabbix /etc/letsencrypt/live/linkview-ip /var/lib/linkview;do
 if test -e "$f";then echo "Existing setup at $f. Stop and inspect.";exit 1;fi
done
if ss -lntH | awk '{print $4}' | grep -E ':(80|8443|9443|10443|18080|18443|8790|8791)$';then echo 'Port already in use';exit 1;fi
apt-get update
apt-get install -y nginx curl python3-venv openssl git iputils-ping
mkdir -p /var/www/linkview-acme
unlink /etc/nginx/sites-enabled/default
conf=/etc/nginx/sites-enabled/linkview
python3 ip-nginx.py "$ip" challenge > "$conf"
nginx -t
systemctl enable --now nginx
systemctl reload nginx
python3 -m venv /opt/lv-cert
/opt/lv-cert/bin/pip install 'certbot>=5.4'
/opt/lv-cert/bin/certbot certonly --cert-name linkview-ip --non-interactive --agree-tos --register-unsafely-without-email --preferred-profile shortlived --webroot --webroot-path /var/www/linkview-acme --ip-address "$ip"
cat >/etc/systemd/system/lv-renew.service <<'UNIT'
[Service]
Type=oneshot
ExecStart=/opt/lv-cert/bin/certbot renew --cert-name linkview-ip --quiet --deploy-hook "/usr/bin/systemctl reload nginx"
UNIT
cat >/etc/systemd/system/lv-renew.timer <<'UNIT'
[Timer]
OnCalendar=*-*-* 00,06,12,18:00:00
RandomizedDelaySec=600
Persistent=true
[Install]
WantedBy=timers.target
UNIT
systemctl daemon-reload
systemctl enable --now lv-renew.timer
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
sed -i "s|^UISP_URL=.*|UISP_URL=https://$ip:9443|;s|^ZABBIX_URL=.*|ZABBIX_URL=https://$ip:10443|" /etc/linkview.env
python3 ip-nginx.py "$ip" > "$conf"
nginx -t
systemctl reload nginx
systemctl restart linkview
echo "Master https://$ip:8443 | UISP https://$ip:9443 | Zabbix https://$ip:10443"
echo 'Check status after startup: sudo bash verify-ip.sh'
