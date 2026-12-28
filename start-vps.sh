#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
if [[ -f /etc/linkview.env ]]; then
  echo 'Existing install: running checks only.'
  sudo bash verify-ip.sh
  exit
fi
read -rp 'VPS public IPv4: ' ip </dev/tty
echo "New VPS only: Master 8443, UISP 9443, Zabbix 10443. Allow public TCP 80 for TLS. Restrict management ports; block direct backend ports."
read -rp 'Type OK to install all services: ' confirm </dev/tty
[[ "$confirm" == OK ]] || exit 1
sudo bash stack-ip.sh "$ip"
for i in {1..18}; do
 if sudo bash verify-ip.sh; then exit 0; fi
 sleep 10
done
echo 'Startup not verified. Check logs before retrying.'
exit 1
