#!/bin/bash
set -euo pipefail
umask 077
cd "$(dirname "$0")"
test ! -e /etc/linkview.env || { echo 'Already installed'; exit 1; }
repo=$(git config --file .git/config --get remote.origin.url || true)
[[ -z "$repo" || "$repo" =~ ^https://github.com/[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$ ]] || exit 1
apt-get update
apt-get install -y python3-venv curl git iputils-ping openssl
id linkview || useradd --system --home-dir /var/lib/linkview linkview
mkdir -p /opt/linkview
python3 -m venv /opt/linkview/env
/opt/linkview/env/bin/pip install librouteros==3.4.1 cryptography flask==3.1.3 gunicorn==23.0.0
chmod 755 /opt/linkview
chmod -R a+rX /opt/linkview/env
install -m755 run.sh /opt/linkview/
install -d -m700 -o linkview /var/lib/linkview/current
cp -r sources.py server.py stage.sh dist /var/lib/linkview/current/
chown -R linkview /var/lib/linkview
pw=$(openssl rand -hex 16)
cat >/etc/linkview.env <<CONF
DATA=/var/lib/linkview
MONITOR=yes
VPN_GATEWAY=
POLL_SECONDS=120
SYNC_SECONDS=300
REPO=$repo
KEY=$(openssl rand -hex 32)
INITIAL_PASSWORD=$pw
WA_VERSION=v27.0
WA_TEMPLATE=device_status
WA_LANG=en_US
UISP_URL=
UISP_TOKEN=
ZABBIX_URL=
ZABBIX_TOKEN=
WA_ID=
WA_TOKEN=
CONF
cat >/etc/systemd/system/linkview.service <<'UNIT'
[Unit]
After=network-online.target
[Service]
User=linkview
EnvironmentFile=/etc/linkview.env
ExecStart=/bin/bash /opt/linkview/run.sh
Restart=always
RestartSec=4
UMask=0077
ProtectSystem=strict
ReadWritePaths=/var/lib/linkview
PrivateTmp=yes
[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable --now linkview
echo "Username admin | password $pw | repository $repo"
